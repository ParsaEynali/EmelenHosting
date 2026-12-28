import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import { z } from 'zod';
import { config } from '../config/env.js';
import { withTransaction } from '../database/transaction.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../validators/schemas.js';
import { HttpError } from '../utils/http.js';

export const paymentsRouter = Router();
paymentsRouter.use(authenticate);

const completionSchema = z.object({ outcome: z.enum(['SUCCESS', 'FAILED']) });

function ensureSimulationEnabled() {
  if (!config.paymentSimulationEnabled || config.nodeEnv === 'production') {
    throw new HttpError(403, 'درگاه آزمایشی فقط در محیط توسعه یا تست فعال است', 'SIMULATED_PAYMENT_DISABLED');
  }
}

paymentsRouter.post('/orders/:orderId/simulated', async (req, res) => {
  ensureSimulationEnabled();

  const payment = await withTransaction(async (client) => {
    const orderResult = await client.query(
      'SELECT id, status, total, currency FROM orders WHERE id = $1 AND user_id = $2 FOR UPDATE',
      [req.params.orderId, req.user!.id],
    );
    const order = orderResult.rows[0];
    if (!order) throw new HttpError(404, 'سفارش پیدا نشد', 'ORDER_NOT_FOUND');
    if (['PAID', 'ACTIVE', 'COMPLETED'].includes(order.status)) {
      throw new HttpError(409, 'این سفارش قبلاً پرداخت شده است', 'ORDER_ALREADY_PAID');
    }
    if (order.status !== 'PENDING') {
      throw new HttpError(409, 'این سفارش در وضعیت قابل پرداخت نیست', 'ORDER_NOT_PAYABLE');
    }

    await client.query(
      "UPDATE payment_transactions SET status = 'FAILED', updated_at = NOW() WHERE order_id = $1 AND status = 'INITIATED' AND expires_at <= NOW()",
      [order.id],
    );
    const existing = await client.query(
      `SELECT id, order_id AS "orderId", amount, currency, status,
              gateway_reference AS "gatewayReference", expires_at AS "expiresAt"
       FROM payment_transactions
       WHERE order_id = $1 AND user_id = $2 AND status = 'INITIATED' AND expires_at > NOW()
       ORDER BY created_at DESC LIMIT 1`,
      [order.id, req.user!.id],
    );
    if (existing.rows[0]) return existing.rows[0];

    const reference = `EH-SANDBOX-${randomBytes(6).toString('hex').toUpperCase()}`;
    const result = await client.query(
      `INSERT INTO payment_transactions
         (order_id, user_id, amount, currency, status, gateway_reference, expires_at)
       VALUES ($1, $2, $3, $4, 'INITIATED', $5, NOW() + INTERVAL '15 minutes')
       RETURNING id, order_id AS "orderId", amount, currency, status,
                 gateway_reference AS "gatewayReference", expires_at AS "expiresAt"`,
      [order.id, req.user!.id, order.total, order.currency, reference],
    );
    return result.rows[0];
  });

  res.status(201).json({ payment, simulated: true });
});

paymentsRouter.post('/:paymentId/complete', async (req, res) => {
  ensureSimulationEnabled();
  const input = validate(completionSchema, req.body);

  const result = await withTransaction(async (client) => {
    const paymentResult = await client.query(
      `SELECT id, order_id, status, gateway_reference, expires_at
       FROM payment_transactions
       WHERE id = $1 AND user_id = $2 FOR UPDATE`,
      [req.params.paymentId, req.user!.id],
    );
    const payment = paymentResult.rows[0];
    if (!payment) throw new HttpError(404, 'تراکنش پیدا نشد', 'PAYMENT_NOT_FOUND');

    if (payment.status !== 'INITIATED') {
      return {
        paymentId: payment.id,
        status: payment.status,
        reference: payment.gateway_reference,
        alreadyCompleted: true,
      };
    }

    if (new Date(payment.expires_at).getTime() <= Date.now()) {
      await client.query(
        "UPDATE payment_transactions SET status = 'FAILED', updated_at = NOW() WHERE id = $1",
        [payment.id],
      );
      return { paymentId: payment.id, status: 'FAILED', reference: payment.gateway_reference, expired: true };
    }

    if (input.outcome === 'FAILED') {
      await client.query(
        "UPDATE payment_transactions SET status = 'FAILED', updated_at = NOW() WHERE id = $1",
        [payment.id],
      );
      return { paymentId: payment.id, status: 'FAILED', reference: payment.gateway_reference };
    }

    const orderUpdate = await client.query(
      `UPDATE orders SET status = 'PAID', updated_at = NOW()
       WHERE id = $1 AND user_id = $2 AND status = 'PENDING'`,
      [payment.order_id, req.user!.id],
    );
    if (orderUpdate.rowCount !== 1) {
      throw new HttpError(409, 'وضعیت سفارش تغییر کرده است؛ پرداخت انجام نشد', 'ORDER_STATE_CHANGED');
    }

    await client.query(
      "UPDATE payment_transactions SET status = 'SUCCEEDED', updated_at = NOW() WHERE id = $1",
      [payment.id],
    );
    const provisioned = await client.query(
      `INSERT INTO hosting_services
         (user_id, order_id, product_id, plan_id, status, resources, activated_at,
          hostname, provisioned_at, control_state)
       SELECT o.user_id, o.id, pl.product_id, pl.id, 'ACTIVE',
         jsonb_build_object(
           'storageMb', pl.storage_mb,
           'ramMb', pl.ram_mb,
           'cpuCores', pl.cpu_cores,
           'bandwidthGb', pl.bandwidth_gb,
           'websites', pl.websites,
           'features', pl.features
         ),
         NOW(),
         'srv-' || LEFT(REPLACE(o.id::text, '-', ''), 10) || '.elemenhost.app',
         NOW(),
         jsonb_build_object(
           'phpVersion', '8.3',
           'nodeVersion', '22 LTS',
           'pythonVersion', '3.12',
           'diskUsageMb', 64,
           'bandwidthUsedGb', 0.4,
           'sslEnabled', TRUE,
           'databases', jsonb_build_array(
             jsonb_build_object('name', 'eh_' || LEFT(REPLACE(o.id::text, '-', ''), 8) || '_main', 'engine', 'PostgreSQL 16', 'sizeMb', 24, 'status', 'ACTIVE')
           ),
           'domains', jsonb_build_array(
             jsonb_build_object('name', 'srv-' || LEFT(REPLACE(o.id::text, '-', ''), 10) || '.elemenhost.app', 'type', 'Primary', 'status', 'ACTIVE')
           ),
           'emailAccounts', '[]'::jsonb,
           'ftpAccounts', '[]'::jsonb,
           'backups', jsonb_build_array(
             jsonb_build_object('id', gen_random_uuid(), 'label', 'Initial service snapshot', 'createdAt', NOW(), 'sizeMb', 64)
           ),
           'cronJobs', '[]'::jsonb,
           'files', jsonb_build_array(
             jsonb_build_object('name', 'public_html', 'kind', 'directory', 'size', '—'),
             jsonb_build_object('name', 'logs', 'kind', 'directory', 'size', '—'),
             jsonb_build_object('name', 'README.txt', 'kind', 'file', 'size', '1.2 KB')
           ),
           'lastActions', '[]'::jsonb
         )
       FROM orders o
       JOIN plans pl ON pl.id = o.plan_id
       WHERE o.id = $1 AND o.user_id = $2
       ON CONFLICT (order_id) DO NOTHING
       RETURNING id`,
      [payment.order_id, req.user!.id],
    );
    let serviceId = provisioned.rows[0]?.id as string | undefined;
    if (!serviceId) {
      const existingService = await client.query(
        'SELECT id FROM hosting_services WHERE order_id = $1 AND user_id = $2',
        [payment.order_id, req.user!.id],
      );
      serviceId = existingService.rows[0]?.id;
    }
    if (!serviceId) {
      throw new HttpError(500, 'ساخت سرویس تکمیل نشد؛ تراکنش قابل ثبت نیست', 'SERVICE_PROVISION_FAILED');
    }

    await client.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'سرویس شما آماده است', 'پرداخت ثبت شد و فضای اختصاصی سرویس شما ایجاد شد.', 'ORDER')`,
      [req.user!.id],
    );

    return { paymentId: payment.id, status: 'SUCCEEDED', reference: payment.gateway_reference, serviceId };
  });

  res.json({ result, simulated: true });
});

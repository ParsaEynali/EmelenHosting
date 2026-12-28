import { Router } from 'express';
import { query } from '../database/pool.js';
import { withTransaction } from '../database/transaction.js';
import { authenticate } from '../middleware/auth.js';
import { HttpError } from '../utils/http.js';
import {
  notificationSettingsSchema,
  orderSchema,
  ticketMessageSchema,
  ticketSchema,
  validate,
} from '../validators/schemas.js';

export const accountRouter = Router();
accountRouter.use(authenticate);

interface PlanRow {
  id: string;
  price: string;
  currency: string;
  is_active: boolean;
  is_configured: boolean;
}

accountRouter.get('/orders/mine', async (req, res) => {
  const result = await query(
    `SELECT o.id, o.status, o.total, o.currency, o.created_at AS "createdAt",
       pl.id AS "planId", pl.name AS "planName", p.name_fa AS "productName"
     FROM orders o
     JOIN plans pl ON pl.id = o.plan_id
     JOIN products p ON p.id = pl.product_id
     WHERE o.user_id = $1 ORDER BY o.created_at DESC`,
    [req.user!.id],
  );
  res.json({ orders: result.rows });
});

accountRouter.post('/orders', async (req, res) => {
  const input = validate(orderSchema, req.body);
  const order = await withTransaction(async (client) => {
    const planResult = await client.query<PlanRow>(
      'SELECT id, price, currency, is_active, is_configured FROM plans WHERE id = $1',
      [input.planId],
    );
    const plan = planResult.rows[0];
    if (!plan || !plan.is_active) {
      throw new HttpError(404, 'پلن درخواست‌شده پیدا نشد', 'PLAN_NOT_FOUND');
    }
    if (!plan.is_configured) {
      throw new HttpError(
        409,
        'قیمت و منابع این پلن هنوز توسط شرکت تنظیم نشده است',
        'PLAN_NOT_CONFIGURED',
      );
    }
    const orderResult = await client.query(
      `INSERT INTO orders (user_id, plan_id, total, currency)
       VALUES ($1, $2, $3, $4)
       RETURNING id, status, total, currency, created_at AS "createdAt"`,
      [req.user!.id, input.planId, plan.price, plan.currency],
    );
    await client.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, 'سفارش شما ثبت شد', 'سفارش شما با موفقیت ثبت شد و در انتظار بررسی است.', 'ORDER')`,
      [req.user!.id],
    );
    return orderResult.rows[0];
  });
  res.status(201).json({ order });
});

accountRouter.get('/orders/:id', async (req, res) => {
  const result = await query(
    `SELECT o.id, o.status, o.total, o.currency, o.created_at AS "createdAt",
       pl.name AS "planName", p.name_fa AS "productName"
     FROM orders o
     JOIN plans pl ON pl.id = o.plan_id
     JOIN products p ON p.id = pl.product_id
     WHERE o.id = $1 AND (o.user_id = $2 OR $3 = 'ADMIN')`,
    [req.params.id, req.user!.id, req.user!.role],
  );
  if (!result.rows[0]) {
    throw new HttpError(404, 'سفارش درخواست‌شده پیدا نشد', 'ORDER_NOT_FOUND');
  }
  res.json({ order: result.rows[0] });
});

accountRouter.get('/services/mine', async (req, res) => {
  const result = await query(
    `SELECT s.id, s.domain, s.status, s.resources, s.activated_at AS "activatedAt", s.created_at AS "createdAt",
       pl.name AS "planName", p.name_fa AS "productName"
     FROM hosting_services s
     JOIN plans pl ON pl.id = s.plan_id
     JOIN products p ON p.id = s.product_id
     WHERE s.user_id = $1 ORDER BY s.created_at DESC`,
    [req.user!.id],
  );
  res.json({ services: result.rows });
});

accountRouter.get('/services/:id', async (req, res) => {
  const result = await query(
    `SELECT s.id, s.domain, s.status, s.resources, s.activated_at AS "activatedAt", s.created_at AS "createdAt",
       pl.name AS "planName", p.name_fa AS "productName"
     FROM hosting_services s
     JOIN plans pl ON pl.id = s.plan_id
     JOIN products p ON p.id = s.product_id
     WHERE s.id = $1 AND (s.user_id = $2 OR $3 = 'ADMIN')`,
    [req.params.id, req.user!.id, req.user!.role],
  );
  if (!result.rows[0]) {
    throw new HttpError(404, 'سرویس درخواست‌شده پیدا نشد', 'SERVICE_NOT_FOUND');
  }
  res.json({ service: result.rows[0] });
});

accountRouter.get('/tickets/mine', async (req, res) => {
  const result = await query(
    `SELECT t.id, t.subject, t.status, t.priority, t.created_at AS "createdAt", t.updated_at AS "updatedAt",
       (SELECT COUNT(*) FROM ticket_messages tm WHERE tm.ticket_id = t.id) AS "messageCount"
     FROM tickets t WHERE t.user_id = $1 ORDER BY t.updated_at DESC`,
    [req.user!.id],
  );
  res.json({ tickets: result.rows });
});

accountRouter.post('/tickets', async (req, res) => {
  const input = validate(ticketSchema, req.body);
  const ticket = await withTransaction(async (client) => {
    const ticketResult = await client.query(
      `INSERT INTO tickets (user_id, subject, priority)
       VALUES ($1, $2, $3)
       RETURNING id, subject, status, priority, created_at AS "createdAt"`,
      [req.user!.id, input.subject, input.priority],
    );
    const created = ticketResult.rows[0];
    await client.query(
      'INSERT INTO ticket_messages (ticket_id, user_id, body) VALUES ($1, $2, $3)',
      [created.id, req.user!.id, input.message],
    );
    return created;
  });
  res.status(201).json({ ticket });
});

accountRouter.get('/tickets/:id', async (req, res) => {
  const ticketResult = await query(
    `SELECT t.id, t.subject, t.status, t.priority, t.created_at AS "createdAt", t.updated_at AS "updatedAt"
     FROM tickets t WHERE t.id = $1 AND (t.user_id = $2 OR $3 = 'ADMIN')`,
    [req.params.id, req.user!.id, req.user!.role],
  );
  const ticket = ticketResult.rows[0];
  if (!ticket) {
    throw new HttpError(404, 'تیکت درخواست‌شده پیدا نشد', 'TICKET_NOT_FOUND');
  }
  const messages = await query(
    `SELECT tm.id, tm.body, tm.created_at AS "createdAt", u.full_name AS "authorName", r.name AS "authorRole"
     FROM ticket_messages tm
     JOIN users u ON u.id = tm.user_id
     JOIN roles r ON r.id = u.role_id
     WHERE tm.ticket_id = $1 ORDER BY tm.created_at`,
    [req.params.id],
  );
  res.json({ ticket, messages: messages.rows });
});

accountRouter.post('/tickets/:id/messages', async (req, res) => {
  const input = validate(ticketMessageSchema, req.body);
  const ticketResult = await query<{
    id: string;
    user_id: string;
    status: string;
  }>('SELECT id, user_id, status FROM tickets WHERE id = $1', [req.params.id]);
  const ticket = ticketResult.rows[0];
  if (!ticket) {
    throw new HttpError(404, 'تیکت درخواست‌شده پیدا نشد', 'TICKET_NOT_FOUND');
  }
  const isAdmin = req.user!.role === 'ADMIN';
  if (!isAdmin && ticket.user_id !== req.user!.id) {
    throw new HttpError(403, 'دسترسی به این تیکت وجود ندارد', 'FORBIDDEN');
  }
  if (!isAdmin && ticket.status === 'CLOSED') {
    throw new HttpError(409, 'این تیکت بسته شده است', 'TICKET_CLOSED');
  }
  const message = await withTransaction(async (client) => {
    const messageResult = await client.query(
      `INSERT INTO ticket_messages (ticket_id, user_id, body)
       VALUES ($1, $2, $3)
       RETURNING id, body, created_at AS "createdAt"`,
      [req.params.id, req.user!.id, input.body],
    );
    await client.query(
      'UPDATE tickets SET status = $2, updated_at = NOW() WHERE id = $1',
      [req.params.id, isAdmin ? 'ANSWERED' : 'OPEN'],
    );
    if (isAdmin) {
      await client.query(
        `INSERT INTO notifications (user_id, title, message, type)
         VALUES ($1, 'پاسخ جدید پشتیبانی', 'به تیکت شما پاسخ داده شد.', 'TICKET')`,
        [ticket.user_id],
      );
    }
    return messageResult.rows[0];
  });
  res.status(201).json({ message });
});

accountRouter.get('/notifications/mine', async (req, res) => {
  const result = await query(
    `SELECT id, title, message, type, is_read AS "isRead", created_at AS "createdAt"
     FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 100`,
    [req.user!.id],
  );
  const unreadCount = result.rows.filter(
    (item) => item.isRead === false,
  ).length;
  res.json({ notifications: result.rows, unreadCount });
});

accountRouter.patch('/notifications/:id/read', async (req, res) => {
  const result = await query(
    `UPDATE notifications SET is_read = TRUE, read_at = NOW()
     WHERE id = $1 AND user_id = $2 RETURNING id, is_read AS "isRead"`,
    [req.params.id, req.user!.id],
  );
  if (!result.rows[0]) {
    throw new HttpError(
      404,
      'اعلان درخواست‌شده پیدا نشد',
      'NOTIFICATION_NOT_FOUND',
    );
  }
  res.json({ notification: result.rows[0] });
});

accountRouter.post('/notifications/read-all', async (req, res) => {
  await query(
    'UPDATE notifications SET is_read = TRUE, read_at = NOW() WHERE user_id = $1',
    [req.user!.id],
  );
  res.json({ message: 'همه اعلان‌ها خوانده شدند' });
});

accountRouter.get('/notification-settings', async (req, res) => {
  const result = await query<{ notification_sound: boolean }>(
    'SELECT notification_sound FROM users WHERE id = $1',
    [req.user!.id],
  );
  res.json({ soundEnabled: result.rows[0]?.notification_sound ?? false });
});

accountRouter.patch('/notification-settings', async (req, res) => {
  const input = validate(notificationSettingsSchema, req.body);
  await query(
    'UPDATE users SET notification_sound = $2, updated_at = NOW() WHERE id = $1',
    [req.user!.id, input.soundEnabled],
  );
  res.json({
    message: 'تنظیم اعلان صوتی به‌روزرسانی شد',
    soundEnabled: input.soundEnabled,
  });
});

accountRouter.get('/dashboard', async (req, res) => {
  const [orders, services, tickets, notifications] = await Promise.all([
    query('SELECT COUNT(*) AS count FROM orders WHERE user_id = $1', [
      req.user!.id,
    ]),
    query('SELECT COUNT(*) AS count FROM hosting_services WHERE user_id = $1', [
      req.user!.id,
    ]),
    query('SELECT COUNT(*) AS count FROM tickets WHERE user_id = $1', [
      req.user!.id,
    ]),
    query(
      'SELECT COUNT(*) AS count FROM notifications WHERE user_id = $1 AND is_read = FALSE',
      [req.user!.id],
    ),
  ]);
  res.json({
    stats: {
      orders: orders.rows[0].count,
      services: services.rows[0].count,
      tickets: tickets.rows[0].count,
      unreadNotifications: notifications.rows[0].count,
    },
  });
});

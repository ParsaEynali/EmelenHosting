import { Router } from 'express';
import { query } from '../database/pool.js';
import { withTransaction } from '../database/transaction.js';
import { authenticate, requireRole } from '../middleware/auth.js';
import type { Role } from '../types/auth.js';
import { HttpError } from '../utils/http.js';
import {
  articleSchema,
  categorySchema,
  orderStatusSchema,
  productCreateSchema,
  productUpdateSchema,
  serviceStatusSchema,
  settingsSchema,
  ticketStatusSchema,
  userUpdateSchema,
  planUpdateSchema,
  validate,
} from '../validators/schemas.js';

export const adminRouter = Router();
adminRouter.use(authenticate, requireRole('ADMIN'));

adminRouter.get('/stats', async (_req, res) => {
  const [users, products, orders, tickets, revenue] = await Promise.all([
    query('SELECT COUNT(*) AS count FROM users'),
    query('SELECT COUNT(*) AS count FROM products'),
    query('SELECT COUNT(*) AS count FROM orders'),
    query("SELECT COUNT(*) AS count FROM tickets WHERE status <> 'CLOSED'"),
    query(
      "SELECT COALESCE(SUM(total), 0) AS total FROM orders WHERE status IN ('PAID', 'ACTIVE', 'COMPLETED')",
    ),
  ]);
  res.json({
    stats: {
      users: users.rows[0].count,
      products: products.rows[0].count,
      orders: orders.rows[0].count,
      openTickets: tickets.rows[0].count,
      revenue: revenue.rows[0].total,
    },
  });
});

adminRouter.get('/users', async (_req, res) => {
  const result = await query(
    `SELECT u.id, u.email, u.full_name AS "fullName", r.name AS role, u.is_active AS "isActive",
       u.notification_sound AS "notificationSound", u.created_at AS "createdAt"
     FROM users u JOIN roles r ON r.id = u.role_id ORDER BY u.created_at DESC`,
  );
  res.json({ users: result.rows });
});

adminRouter.patch('/users/:id', async (req, res) => {
  const input = validate(userUpdateSchema, req.body);
  const currentResult = await query<{
    id: string;
    role: Role;
    is_active: boolean;
  }>(
    `SELECT u.id, r.name AS role, u.is_active FROM users u JOIN roles r ON r.id = u.role_id WHERE u.id = $1`,
    [req.params.id],
  );
  const current = currentResult.rows[0];
  if (!current) {
    throw new HttpError(404, 'کاربر درخواست‌شده پیدا نشد', 'USER_NOT_FOUND');
  }
  if (
    current.id === req.user!.id &&
    (input.role === 'USER' || input.isActive === false)
  ) {
    throw new HttpError(
      400,
      'نمی‌توانید نقش یا وضعیت حساب خود را غیرفعال کنید',
      'SELF_LOCKOUT',
    );
  }
  const role = input.role ?? current.role;
  const isActive = input.isActive ?? current.is_active;
  const result = await query(
    `UPDATE users SET role_id = (SELECT id FROM roles WHERE name = $2), is_active = $3, updated_at = NOW()
     WHERE id = $1
     RETURNING id, email, full_name AS "fullName", is_active AS "isActive"`,
    [req.params.id, role, isActive],
  );
  res.json({ user: { ...result.rows[0], role } });
});

adminRouter.get('/products', async (_req, res) => {
  const result = await query(
    `SELECT p.id, p.slug, p.name_fa AS "nameFa", p.description_fa AS "descriptionFa",
       p.features, p.is_active AS "isActive",
       (SELECT COUNT(*) FROM plans pl WHERE pl.product_id = p.id) AS "planCount"
     FROM products p ORDER BY p.created_at`,
  );
  res.json({ products: result.rows });
});

adminRouter.post('/products', async (req, res) => {
  const input = validate(productCreateSchema, req.body);
  try {
    const product = await withTransaction(async (client) => {
      const result = await client.query(
        `INSERT INTO products (slug, name_fa, description_fa, features, is_active)
         VALUES ($1, $2, $3, $4::jsonb, $5)
         RETURNING id, slug, name_fa AS "nameFa", description_fa AS "descriptionFa", features, is_active AS "isActive"`,
        [
          input.slug,
          input.nameFa,
          input.descriptionFa,
          JSON.stringify(input.features),
          input.isActive,
        ],
      );
      const planNames = ['پایه', 'استاندارد', 'حرفه‌ای', 'سازمانی'];
      for (const [index, name] of planNames.entries()) {
        await client.query(
          'INSERT INTO plans (product_id, name, sort_order) VALUES ($1, $2, $3)',
          [result.rows[0].id, name, index + 1],
        );
      }
      return result.rows[0];
    });
    res.status(201).json({ product });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new HttpError(409, 'محصولی با این نشانی وجود دارد', 'SLUG_EXISTS');
    }
    throw error;
  }
});

adminRouter.patch('/products/:id', async (req, res) => {
  const input = validate(productUpdateSchema, req.body);
  const result = await query(
    `UPDATE products SET
       name_fa = COALESCE($2, name_fa),
       description_fa = COALESCE($3, description_fa),
       features = COALESCE($4::jsonb, features),
       is_active = COALESCE($5, is_active),
       updated_at = NOW()
     WHERE id = $1
     RETURNING id, slug, name_fa AS "nameFa", description_fa AS "descriptionFa", features, is_active AS "isActive"`,
    [
      req.params.id,
      input.nameFa ?? null,
      input.descriptionFa ?? null,
      input.features ? JSON.stringify(input.features) : null,
      input.isActive ?? null,
    ],
  );
  if (!result.rows[0]) {
    throw new HttpError(404, 'محصول درخواست‌شده پیدا نشد', 'PRODUCT_NOT_FOUND');
  }
  res.json({ product: result.rows[0] });
});

adminRouter.get('/plans', async (_req, res) => {
  const result = await query(
    `SELECT pl.id, pl.name, pl.price, pl.currency, pl.billing_period AS "billingPeriod",
       pl.storage_mb AS "storageMb", pl.ram_mb AS "ramMb", pl.cpu_cores AS "cpuCores",
       pl.bandwidth_gb AS "bandwidthGb", pl.websites, pl.features, pl.support_status AS "supportStatus",
       pl.is_configured AS "isConfigured", pl.is_active AS "isActive", pl.sort_order AS "sortOrder",
       p.name_fa AS "productName", p.slug AS "productSlug"
     FROM plans pl JOIN products p ON p.id = pl.product_id
     ORDER BY p.created_at, pl.sort_order`,
  );
  res.json({ plans: result.rows });
});

adminRouter.patch('/plans/:id', async (req, res) => {
  const input = validate(planUpdateSchema, req.body);
  const result = await query(
    `UPDATE plans SET
       name = COALESCE($2, name),
       price = COALESCE($3, price),
       billing_period = COALESCE($4, billing_period),
       storage_mb = COALESCE($5, storage_mb),
       ram_mb = COALESCE($6, ram_mb),
       cpu_cores = COALESCE($7, cpu_cores),
       bandwidth_gb = COALESCE($8, bandwidth_gb),
       websites = COALESCE($9, websites),
       features = COALESCE($10::jsonb, features),
       support_status = COALESCE($11, support_status),
       is_configured = COALESCE($12, is_configured),
       is_active = COALESCE($13, is_active),
       updated_at = NOW()
     WHERE id = $1
     RETURNING id, name, price, is_configured AS "isConfigured", is_active AS "isActive"`,
    [
      req.params.id,
      input.name ?? null,
      input.price ?? null,
      input.billingPeriod ?? null,
      input.storageMb ?? null,
      input.ramMb ?? null,
      input.cpuCores ?? null,
      input.bandwidthGb ?? null,
      input.websites ?? null,
      input.features ? JSON.stringify(input.features) : null,
      input.supportStatus ?? null,
      input.isConfigured ?? null,
      input.isActive ?? null,
    ],
  );
  if (!result.rows[0]) {
    throw new HttpError(404, 'پلن درخواست‌شده پیدا نشد', 'PLAN_NOT_FOUND');
  }
  res.json({ plan: result.rows[0] });
});

adminRouter.get('/orders', async (_req, res) => {
  const result = await query(
    `SELECT o.id, o.status, o.total, o.currency, o.created_at AS "createdAt",
       u.full_name AS "userName", u.email AS "userEmail", pl.name AS "planName", p.name_fa AS "productName"
     FROM orders o
     JOIN users u ON u.id = o.user_id
     JOIN plans pl ON pl.id = o.plan_id
     JOIN products p ON p.id = pl.product_id
     ORDER BY o.created_at DESC`,
  );
  res.json({ orders: result.rows });
});

adminRouter.patch('/orders/:id/status', async (req, res) => {
  const input = validate(orderStatusSchema, req.body);
  const order = await withTransaction(async (client) => {
    const currentResult = await client.query(
      'SELECT id, user_id FROM orders WHERE id = $1 FOR UPDATE',
      [req.params.id],
    );
    const currentOrder = currentResult.rows[0];
    if (!currentOrder) {
      throw new HttpError(404, 'سفارش درخواست‌شده پیدا نشد', 'ORDER_NOT_FOUND');
    }
    const result = await client.query(
      `UPDATE orders SET status = $2, updated_at = NOW() WHERE id = $1
       RETURNING id, status, total, currency, updated_at AS "updatedAt"`,
      [req.params.id, input.status],
    );
    const serviceStatus =
      input.status === 'ACTIVE' || input.status === 'COMPLETED'
        ? 'ACTIVE'
        : input.status === 'CANCELLED'
          ? 'CANCELLED'
          : 'PENDING';
    await client.query(
      `INSERT INTO hosting_services (user_id, order_id, product_id, plan_id, status, resources, activated_at)
       SELECT o.user_id, o.id, pl.product_id, pl.id, $2::varchar,
         jsonb_build_object('plan', pl.name, 'price', pl.price),
         CASE WHEN $3 THEN NOW() ELSE NULL END
       FROM orders o JOIN plans pl ON pl.id = o.plan_id WHERE o.id = $1
       ON CONFLICT (order_id) DO NOTHING`,
      [req.params.id, serviceStatus, serviceStatus === 'ACTIVE'],
    );
    await client.query(
      `UPDATE hosting_services SET status = $2, updated_at = NOW(),
         activated_at = CASE WHEN $3 THEN COALESCE(activated_at, NOW()) ELSE activated_at END
       WHERE order_id = $1`,
      [req.params.id, serviceStatus, serviceStatus === 'ACTIVE'],
    );
    await client.query(
      `INSERT INTO notifications (user_id, title, message, type)
       VALUES ($1, $2, $3, 'ORDER')`,
      [
        currentOrder.user_id,
        `وضعیت سفارش به‌روز شد: ${input.status}`,
        'وضعیت جدید سفارش در پنل کاربری شما قابل مشاهده است.',
      ],
    );
    return result.rows[0];
  });
  res.json({ order });
});

adminRouter.get('/services', async (_req, res) => {
  const result = await query(
    `SELECT s.id, s.domain, s.status, s.created_at AS "createdAt",
       u.full_name AS "userName", u.email AS "userEmail", pl.name AS "planName", p.name_fa AS "productName"
     FROM hosting_services s
     JOIN users u ON u.id = s.user_id
     JOIN plans pl ON pl.id = s.plan_id
     JOIN products p ON p.id = s.product_id
     ORDER BY s.created_at DESC`,
  );
  res.json({ services: result.rows });
});

adminRouter.patch('/services/:id/status', async (req, res) => {
  const input = validate(serviceStatusSchema, req.body);
  const result = await query(
    `UPDATE hosting_services SET status = $2, updated_at = NOW(),
       activated_at = CASE WHEN $3 THEN COALESCE(activated_at, NOW()) ELSE activated_at END
     WHERE id = $1 RETURNING id, status, updated_at AS "updatedAt"`,
    [req.params.id, input.status, input.status === 'ACTIVE'],
  );
  if (!result.rows[0]) {
    throw new HttpError(404, 'سرویس درخواست‌شده پیدا نشد', 'SERVICE_NOT_FOUND');
  }
  res.json({ service: result.rows[0] });
});

adminRouter.get('/tickets', async (_req, res) => {
  const result = await query(
    `SELECT t.id, t.subject, t.status, t.priority, t.created_at AS "createdAt", t.updated_at AS "updatedAt",
       u.full_name AS "userName", u.email AS "userEmail"
     FROM tickets t JOIN users u ON u.id = t.user_id ORDER BY t.updated_at DESC`,
  );
  res.json({ tickets: result.rows });
});

adminRouter.patch('/tickets/:id/status', async (req, res) => {
  const input = validate(ticketStatusSchema, req.body);
  const result = await query(
    `UPDATE tickets SET status = $2, updated_at = NOW() WHERE id = $1
     RETURNING id, status, updated_at AS "updatedAt"`,
    [req.params.id, input.status],
  );
  if (!result.rows[0]) {
    throw new HttpError(404, 'تیکت درخواست‌شده پیدا نشد', 'TICKET_NOT_FOUND');
  }
  res.json({ ticket: result.rows[0] });
});

adminRouter.get('/articles', async (_req, res) => {
  const result = await query(
    `SELECT a.id, a.slug, a.title, a.excerpt, a.content, a.published,
       a.created_at AS "createdAt", a.updated_at AS "updatedAt"
     FROM articles a ORDER BY a.created_at DESC`,
  );
  res.json({ articles: result.rows });
});

adminRouter.post('/articles', async (req, res) => {
  const input = validate(articleSchema, req.body);
  try {
    const article = await withTransaction(async (client) => {
      const result = await client.query(
        `INSERT INTO articles (slug, title, excerpt, content, published)
         VALUES ($1, $2, $3, $4, $5) RETURNING id, slug, title, published`,
        [
          input.slug,
          input.title,
          input.excerpt,
          input.content,
          input.published,
        ],
      );
      for (const categoryId of input.categoryIds) {
        await client.query(
          'INSERT INTO article_categories (article_id, category_id) VALUES ($1, $2)',
          [result.rows[0].id, categoryId],
        );
      }
      return result.rows[0];
    });
    res.status(201).json({ article });
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    ) {
      throw new HttpError(
        409,
        'مقاله‌ای با این نشانی وجود دارد',
        'SLUG_EXISTS',
      );
    }
    throw error;
  }
});

adminRouter.patch('/articles/:id', async (req, res) => {
  const input = validate(articleSchema.partial(), req.body);
  const article = await withTransaction(async (client) => {
    const result = await client.query(
      `UPDATE articles SET
         slug = COALESCE($2, slug), title = COALESCE($3, title), excerpt = COALESCE($4, excerpt),
         content = COALESCE($5, content), published = COALESCE($6, published), updated_at = NOW()
       WHERE id = $1 RETURNING id, slug, title, published`,
      [
        req.params.id,
        input.slug ?? null,
        input.title ?? null,
        input.excerpt ?? null,
        input.content ?? null,
        input.published ?? null,
      ],
    );
    if (!result.rows[0]) {
      throw new HttpError(
        404,
        'مقاله درخواست‌شده پیدا نشد',
        'ARTICLE_NOT_FOUND',
      );
    }
    if (input.categoryIds) {
      await client.query(
        'DELETE FROM article_categories WHERE article_id = $1',
        [req.params.id],
      );
      for (const categoryId of input.categoryIds) {
        await client.query(
          'INSERT INTO article_categories (article_id, category_id) VALUES ($1, $2)',
          [req.params.id, categoryId],
        );
      }
    }
    return result.rows[0];
  });
  res.json({ article });
});

adminRouter.get('/categories', async (_req, res) => {
  const result = await query(
    'SELECT id, name, slug FROM categories ORDER BY name',
  );
  res.json({ categories: result.rows });
});

adminRouter.post('/categories', async (req, res) => {
  const input = validate(categorySchema, req.body);
  const result = await query(
    'INSERT INTO categories (name, slug) VALUES ($1, $2) RETURNING id, name, slug',
    [input.name, input.slug],
  );
  res.status(201).json({ category: result.rows[0] });
});

adminRouter.get('/contact-messages', async (_req, res) => {
  const result = await query(
    `SELECT id, name, email, message, is_read AS "isRead", created_at AS "createdAt"
     FROM contact_messages ORDER BY created_at DESC`,
  );
  res.json({ messages: result.rows });
});

adminRouter.patch('/contact-messages/:id/read', async (req, res) => {
  const result = await query(
    'UPDATE contact_messages SET is_read = TRUE WHERE id = $1 RETURNING id, is_read AS "isRead"',
    [req.params.id],
  );
  if (!result.rows[0]) {
    throw new HttpError(404, 'پیام درخواست‌شده پیدا نشد', 'MESSAGE_NOT_FOUND');
  }
  res.json({ message: result.rows[0] });
});

adminRouter.get('/settings', async (_req, res) => {
  const result = await query(
    'SELECT key, value FROM site_settings ORDER BY key',
  );
  res.json({ settings: result.rows });
});

adminRouter.put('/settings', async (req, res) => {
  const input = validate(settingsSchema, req.body);
  await withTransaction(async (client) => {
    for (const [key, value] of Object.entries(input)) {
      await client.query(
        `INSERT INTO site_settings (key, value, updated_at) VALUES ($1, $2, NOW())
         ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, updated_at = NOW()`,
        [key, value],
      );
    }
  });
  res.json({ message: 'تنظیمات سایت ذخیره شد' });
});

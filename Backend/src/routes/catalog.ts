import { Router } from 'express';
import { query } from '../database/pool.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { HttpError } from '../utils/http.js';
import { contactSchema, validate } from '../validators/schemas.js';

export const catalogRouter = Router();

interface Spec {
  label: string;
  value: string;
}

interface PlanRow {
  id: string;
  name: string;
  price: number;
  currency: string;
  billingPeriod: string;
  storageMb: number;
  ramMb: number;
  cpuCores: number;
  bandwidthGb: number;
  websites: number;
  features: Record<string, unknown>;
  supportStatus: string;
  isConfigured: boolean;
  sortOrder: number;
}

interface ProductRow {
  id: string;
  slug: string;
  nameFa: string;
  descriptionFa: string;
  features: Spec[];
  plans: PlanRow[];
}

const productSelection = `
  SELECT p.id, p.slug, p.name_fa AS "nameFa", p.description_fa AS "descriptionFa", p.features,
    COALESCE(
      json_agg(
        json_build_object(
          'id', pl.id, 'name', pl.name, 'price', pl.price, 'currency', pl.currency,
          'billingPeriod', pl.billing_period, 'storageMb', pl.storage_mb, 'ramMb', pl.ram_mb,
          'cpuCores', pl.cpu_cores, 'bandwidthGb', pl.bandwidth_gb, 'websites', pl.websites,
          'features', pl.features, 'supportStatus', pl.support_status,
          'isConfigured', pl.is_configured, 'isActive', pl.is_active, 'sortOrder', pl.sort_order
        ) ORDER BY pl.sort_order
      ) FILTER (WHERE pl.id IS NOT NULL),
      '[]'::json
    ) AS plans
  FROM products p
  LEFT JOIN plans pl ON pl.product_id = p.id AND pl.is_active = TRUE
`;

catalogRouter.get('/products', async (_req, res) => {
  const result = await query<ProductRow>(
    `${productSelection} WHERE p.is_active = TRUE GROUP BY p.id ORDER BY p.created_at`,
  );
  res.json({ products: result.rows });
});

catalogRouter.get('/products/:slug', async (req, res) => {
  const result = await query<ProductRow>(
    `${productSelection} WHERE p.slug = $1 AND p.is_active = TRUE GROUP BY p.id`,
    [req.params.slug],
  );
  const product = result.rows[0];
  if (!product) {
    throw new HttpError(404, 'محصول درخواست‌شده پیدا نشد', 'PRODUCT_NOT_FOUND');
  }
  res.json({ product });
});

catalogRouter.get('/articles', async (_req, res) => {
  const result = await query(
    `SELECT a.id, a.slug, a.title, a.excerpt, a.published, a.created_at AS "createdAt",
      COALESCE(
        json_agg(json_build_object('id', c.id, 'name', c.name, 'slug', c.slug))
          FILTER (WHERE c.id IS NOT NULL),
        '[]'::json
      ) AS categories
     FROM articles a
     LEFT JOIN article_categories ac ON ac.article_id = a.id
     LEFT JOIN categories c ON c.id = ac.category_id
     WHERE a.published = TRUE
     GROUP BY a.id ORDER BY a.created_at DESC`,
  );
  res.json({ articles: result.rows });
});

catalogRouter.get('/articles/:slug', async (req, res) => {
  const result = await query(
    `SELECT a.id, a.slug, a.title, a.excerpt, a.content, a.published,
       a.created_at AS "createdAt", a.updated_at AS "updatedAt"
     FROM articles a WHERE a.slug = $1 AND a.published = TRUE`,
    [req.params.slug],
  );
  const article = result.rows[0];
  if (!article) {
    throw new HttpError(404, 'مقاله درخواست‌شده پیدا نشد', 'ARTICLE_NOT_FOUND');
  }
  res.json({ article });
});

catalogRouter.get('/categories', async (_req, res) => {
  const result = await query(
    'SELECT id, name, slug FROM categories ORDER BY name',
  );
  res.json({ categories: result.rows });
});

catalogRouter.get('/settings/public', async (_req, res) => {
  const result = await query<{ key: string; value: string }>(
    "SELECT key, value FROM site_settings WHERE key IN ('support_email', 'support_phone', 'address')",
  );
  const settings: Record<string, string> = {
    support_email: '',
    support_phone: '',
    address: '',
  };
  for (const row of result.rows) {
    settings[row.key] = row.value;
  }
  res.json({ settings });
});

catalogRouter.post('/contact', rateLimit(5), async (req, res) => {
  const input = validate(contactSchema, req.body);
  await query(
    'INSERT INTO contact_messages (name, email, message) VALUES ($1, $2, $3)',
    [input.name, input.email, input.message],
  );
  res
    .status(201)
    .json({ message: 'پیام شما ثبت شد؛ کارشناسان ما بررسی می‌کنند' });
});

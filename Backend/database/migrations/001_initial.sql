CREATE TABLE roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(20) NOT NULL UNIQUE CHECK (name IN ('USER', 'ADMIN')),
  label_fa VARCHAR(100) NOT NULL
);

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  role_id INTEGER NOT NULL REFERENCES roles(id),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  notification_sound BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE refresh_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  revoked_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(180) NOT NULL UNIQUE,
  name_fa VARCHAR(160) NOT NULL,
  description_fa TEXT NOT NULL,
  features JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL,
  price NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'IRT',
  billing_period VARCHAR(20) NOT NULL DEFAULT 'monthly' CHECK (billing_period IN ('monthly', 'yearly')),
  storage_mb INTEGER NOT NULL DEFAULT 0 CHECK (storage_mb >= 0),
  ram_mb INTEGER NOT NULL DEFAULT 0 CHECK (ram_mb >= 0),
  cpu_cores NUMERIC(6, 2) NOT NULL DEFAULT 0 CHECK (cpu_cores >= 0),
  bandwidth_gb NUMERIC(10, 2) NOT NULL DEFAULT 0 CHECK (bandwidth_gb >= 0),
  websites INTEGER NOT NULL DEFAULT 0 CHECK (websites >= 0),
  features JSONB NOT NULL DEFAULT '{}'::jsonb,
  support_status VARCHAR(160) NOT NULL DEFAULT 'پشتیبانی استاندارد',
  is_configured BOOLEAN NOT NULL DEFAULT FALSE,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (product_id, name)
);

CREATE TABLE orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  plan_id UUID NOT NULL REFERENCES plans(id),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PAID', 'ACTIVE', 'CANCELLED', 'COMPLETED')),
  total NUMERIC(14, 2) NOT NULL,
  currency VARCHAR(3) NOT NULL DEFAULT 'IRT',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE hosting_services (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  order_id UUID NOT NULL UNIQUE REFERENCES orders(id),
  product_id UUID NOT NULL REFERENCES products(id),
  plan_id UUID NOT NULL REFERENCES plans(id),
  domain VARCHAR(255),
  status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'ACTIVE', 'SUSPENDED', 'CANCELLED')),
  resources JSONB NOT NULL DEFAULT '{}'::jsonb,
  activated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  subject VARCHAR(160) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'ANSWERED', 'CLOSED')),
  priority VARCHAR(10) NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW', 'NORMAL', 'HIGH')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE ticket_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id),
  body TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  slug VARCHAR(100) NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(180) NOT NULL UNIQUE,
  title VARCHAR(200) NOT NULL,
  excerpt TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL,
  published BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE article_categories (
  article_id UUID NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  PRIMARY KEY (article_id, category_id)
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  message TEXT NOT NULL,
  type VARCHAR(40) NOT NULL DEFAULT 'INFO',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL,
  message TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE site_settings (
  key VARCHAR(100) PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_role ON users(role_id);
CREATE INDEX idx_refresh_tokens_user ON refresh_tokens(user_id);
CREATE INDEX idx_password_resets_user ON password_resets(user_id);
CREATE INDEX idx_plans_product ON plans(product_id);
CREATE INDEX idx_orders_user ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_services_user ON hosting_services(user_id);
CREATE INDEX idx_services_status ON hosting_services(status);
CREATE INDEX idx_tickets_user ON tickets(user_id);
CREATE INDEX idx_ticket_messages_ticket ON ticket_messages(ticket_id);
CREATE INDEX idx_articles_published ON articles(published);
CREATE INDEX idx_notifications_user ON notifications(user_id, is_read);

INSERT INTO roles (name, label_fa) VALUES
  ('USER', 'کاربر'),
  ('ADMIN', 'مدیر')
ON CONFLICT (name) DO NOTHING;

INSERT INTO products (slug, name_fa, description_fa, features) VALUES
  ('python-host', 'هاست Python', 'میزبانی اختصاصی برای اجرای برنامه‌های Python، Django و Flask با محیط ایزوله و منابع قابل مشاهده.', '[{"label":"نسخه Python","value":"تعیین می‌شود"},{"label":"تعداد Application","value":"تعیین می‌شود"},{"label":"فریم‌ورک‌ها","value":"Django و Flask"}]'::jsonb),
  ('nodejs-host', 'هاست Node.js', 'محیط میزبانی برای برنامه‌های Node.js با پشتیبانی از npm و اجرای دائمی Application.', '[{"label":"نسخه Node.js","value":"تعیین می‌شود"},{"label":"پشتیبانی npm","value":"بله"},{"label":"اجرای Application","value":"بله"}]'::jsonb),
  ('linux-host', 'هاست Linux', 'هاست لینوکسی برای سایت‌ها و برنامه‌های تحت وب با منابع قابل انتخاب و دسترسی مدیریت استاندارد.', '[{"label":"سیستم‌عامل","value":"Linux"},{"label":"پنل مدیریت","value":"تعیین می‌شود"},{"label":"دسترسی SSH","value":"تعیین می‌شود"}]'::jsonb),
  ('wordpress-host', 'هاست WordPress', 'میزبانی بهینه‌شده برای WordPress با تمرکز بر سرعت، امنیت و نگهداری آسان سایت.', '[{"label":"SSL","value":"تعیین می‌شود"},{"label":"بکاپ","value":"تعیین می‌شود"},{"label":"بهینه‌سازی WordPress","value":"بله"}]'::jsonb),
  ('woocommerce-host', 'هاست WooCommerce', 'زیرساخت میزبانی برای فروشگاه‌های WooCommerce با منابع مناسب برای کاتالوگ و فرآیند خرید.', '[{"label":"SSL","value":"تعیین می‌شود"},{"label":"بکاپ","value":"تعیین می‌شود"},{"label":"بهینه‌سازی فروشگاه","value":"تعیین می‌شود"}]'::jsonb),
  ('vps', 'VPS', 'سرور مجازی با منابع اختصاص‌یافته برای برنامه‌نویسان و کسب‌وکارها جهت اجرای سرویس‌های دلخواه.', '[{"label":"vCPU","value":"تعیین می‌شود"},{"label":"ذخیره‌سازی","value":"SSD یا NVMe"},{"label":"دسترسی Root","value":"بله"}]'::jsonb),
  ('special-personal-servers', 'سرورهای شخصی ویژه', 'سرورهای شخصی با پیکربندی سفارشی برای پروژه‌ها و نیازهایی که در پلن‌های استاندارد جای نمی‌گیرند.', '[{"label":"سخت‌افزار","value":"تعیین می‌شود"},{"label":"پیکربندی","value":"سفارشی"},{"label":"پشتیبانی","value":"تعیین می‌شود"}]'::jsonb)
ON CONFLICT (slug) DO NOTHING;

WITH plan_seed AS (
  SELECT p.id AS product_id, s.name, s.sort_order
  FROM products p
  JOIN (
    VALUES
      ('python-host', 'پایه', 1), ('python-host', 'استاندارد', 2), ('python-host', 'حرفه‌ای', 3), ('python-host', 'سازمانی', 4),
      ('nodejs-host', 'پایه', 1), ('nodejs-host', 'استاندارد', 2), ('nodejs-host', 'حرفه‌ای', 3), ('nodejs-host', 'سازمانی', 4),
      ('linux-host', 'پایه', 1), ('linux-host', 'استاندارد', 2), ('linux-host', 'حرفه‌ای', 3), ('linux-host', 'سازمانی', 4),
      ('wordpress-host', 'پایه', 1), ('wordpress-host', 'استاندارد', 2), ('wordpress-host', 'حرفه‌ای', 3), ('wordpress-host', 'سازمانی', 4),
      ('woocommerce-host', 'پایه', 1), ('woocommerce-host', 'استاندارد', 2), ('woocommerce-host', 'حرفه‌ای', 3), ('woocommerce-host', 'سازمانی', 4),
      ('vps', 'پایه', 1), ('vps', 'استاندارد', 2), ('vps', 'حرفه‌ای', 3), ('vps', 'سازمانی', 4),
      ('special-personal-servers', 'پایه', 1), ('special-personal-servers', 'استاندارد', 2), ('special-personal-servers', 'حرفه‌ای', 3), ('special-personal-servers', 'سازمانی', 4)
  ) AS s(slug, name, sort_order) ON s.slug = p.slug
)
INSERT INTO plans (product_id, name, sort_order, features, support_status, is_configured)
SELECT product_id, name, sort_order, '{}'::jsonb, 'پشتیبانی استاندارد', FALSE
FROM plan_seed
ON CONFLICT (product_id, name) DO NOTHING;

INSERT INTO categories (name, slug) VALUES
  ('راهنمای میزبانی', 'hosting-guides'),
  ('امنیت وب', 'web-security'),
  ('بهینه‌سازی سایت', 'site-optimization')
ON CONFLICT (slug) DO NOTHING;

INSERT INTO articles (slug, title, excerpt, content, published) VALUES
  ('choose-hosting-plan', 'چطور پلن میزبانی مناسب انتخاب کنیم؟', 'با توجه به نوع پروژه، ترافیک و منابع موردنیاز، انتخاب آگاهانه‌تری داشته باشید.', $article$برای انتخاب پلن میزبانی، ابتدا نوع پروژه را مشخص کنید. سایت وردپرسی، فروشگاه آنلاین و برنامه Python یا Node.js هرکدام به منابع متفاوتی نیاز دارند. سپس تعداد بازدیدکننده هم‌زمان و حجم داده‌ها را بررسی کنید. در نهایت امکان ارتقا پلن را در نظر بگیرید تا با رشد پروژه مجبور به جابه‌جایی نشوید.$article$, TRUE),
  ('website-security-checklist', 'چک‌لیست امنیت وب‌سایت', 'اقدام‌های ساده و مؤثر برای کاهش ریسک در وب‌سایت.', $article$رمز عبور قوی و منحصربه‌فرد برای پنل هاست انتخاب کنید. به‌روزرسانی هسته، افزونه‌ها و قالب‌ها را جدی بگیرید. از SSL استفاده کنید و بکاپ‌های منظم داشته باشید. دسترسی کاربران را محدود به نقش موردنیاز کنید و ورودهای غیرعادی را پایش نمایید.$article$, TRUE),
  ('website-performance', 'افزایش سرعت بارگذاری وب‌سایت', 'راهکارهایی برای بهبود تجربه کاربر و عملکرد سایت.', $article$تصاویر را پیش از بارگذاری روی سایت به فرمت WebP تبدیل کنید. کدهای غیرضروری و درخواست‌های اضافی را حذف نمایید. از کش مناسب سرور و مرورگر استفاده کنید. فونت‌ها و اسکریپت‌های سنگین را با دقت بارگذاری کنید تا محتوای اصلی سریع‌تر دیده شود.$article$, TRUE)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO article_categories (article_id, category_id)
SELECT a.id, c.id FROM articles a, categories c
WHERE (a.slug = 'choose-hosting-plan' AND c.slug = 'hosting-guides')
   OR (a.slug = 'website-security-checklist' AND c.slug = 'web-security')
   OR (a.slug = 'website-performance' AND c.slug = 'site-optimization')
ON CONFLICT DO NOTHING;

INSERT INTO site_settings (key, value) VALUES
  ('support_email', ''),
  ('support_phone', ''),
  ('address', '')
ON CONFLICT (key) DO NOTHING;

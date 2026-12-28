-- Publish a complete starter catalog with fixed, clearly defined plan limits.
UPDATE products SET
  description_fa = CASE slug
    WHEN 'python-host' THEN 'هاست Python برای اجرای پروژه‌های Django، Flask و FastAPI؛ مناسب وب‌اپلیکیشن‌ها، پنل‌های مدیریتی و APIهای پایتونی.'
    WHEN 'nodejs-host' THEN 'هاست Node.js برای اجرای سرویس‌های Express، NestJS و برنامه‌های TypeScript؛ مناسب API، وب‌اپلیکیشن و پروژه‌های JavaScript.'
    WHEN 'linux-host' THEN 'هاست لینوکسی برای وب‌سایت‌ها و سرویس‌های سبک با فضای NVMe، مدیریت آسان و منابع مشخص در هر پلن.'
    WHEN 'wordpress-host' THEN 'هاست WordPress برای وب‌سایت‌های شرکتی، خبری و محتوایی؛ با فضای NVMe، SSL رایگان و پیکربندی بهینه PHP و پایگاه داده.'
    WHEN 'woocommerce-host' THEN 'هاست WooCommerce برای فروشگاه‌های آنلاین؛ با منابع بالاتر، فضای NVMe و امکانات مناسب مدیریت محصولات و سفارش‌ها.'
    WHEN 'vps' THEN 'سرور مجازی VPS با دسترسی Root، منابع مشخص و امکان انتخاب سیستم‌عامل؛ مناسب توسعه‌دهندگان، سرویس‌های آنلاین و پروژه‌های در حال رشد.'
    WHEN 'special-personal-servers' THEN 'سرورهای شخصی و اختصاصی برای پروژه‌های حرفه‌ای؛ با منابع بالاتر، کنترل کامل محیط اجرا و پیکربندی متناسب با بار کاری.'
    ELSE description_fa
  END,
  features = CASE slug
    WHEN 'python-host' THEN '[{"label":"Runtime","value":"Python 3.10 تا 3.13"},{"label":"Frameworks","value":"Django، Flask، FastAPI"},{"label":"Package manager","value":"pip و virtualenv"},{"label":"Database","value":"PostgreSQL و MySQL"},{"label":"Web server","value":"Nginx"},{"label":"SSL","value":"رایگان"},{"label":"Backup","value":"روزانه"}]'::jsonb
    WHEN 'nodejs-host' THEN '[{"label":"Runtime","value":"Node.js LTS"},{"label":"Frameworks","value":"Express و NestJS"},{"label":"Package manager","value":"npm و pnpm"},{"label":"Process manager","value":"PM2"},{"label":"Database","value":"PostgreSQL و MySQL"},{"label":"SSL","value":"رایگان"},{"label":"Backup","value":"روزانه"}]'::jsonb
    WHEN 'linux-host' THEN '[{"label":"Operating system","value":"Linux"},{"label":"Storage","value":"NVMe SSD"},{"label":"Web server","value":"Nginx"},{"label":"Database","value":"MySQL و PostgreSQL"},{"label":"SSL","value":"رایگان"},{"label":"Control panel","value":"مدیریت هاست"},{"label":"Backup","value":"روزانه"}]'::jsonb
    WHEN 'wordpress-host' THEN '[{"label":"CMS","value":"WordPress"},{"label":"PHP","value":"8.1 تا 8.4"},{"label":"Database","value":"MariaDB"},{"label":"Web server","value":"LiteSpeed"},{"label":"Cache","value":"پشتیبانی از افزونه‌های کش"},{"label":"SSL","value":"رایگان"},{"label":"Backup","value":"روزانه"}]'::jsonb
    WHEN 'woocommerce-host' THEN '[{"label":"Platform","value":"WordPress + WooCommerce"},{"label":"PHP","value":"8.1 تا 8.4"},{"label":"Database","value":"MariaDB"},{"label":"Web server","value":"LiteSpeed"},{"label":"Cache","value":"کش سازگار با فروشگاه"},{"label":"SSL","value":"رایگان"},{"label":"Backup","value":"روزانه"}]'::jsonb
    WHEN 'vps' THEN '[{"label":"Virtualization","value":"KVM"},{"label":"Storage","value":"NVMe SSD"},{"label":"Access","value":"Root کامل"},{"label":"Operating systems","value":"Ubuntu، Debian، AlmaLinux"},{"label":"Network","value":"IPv4 اختصاصی"},{"label":"Firewall","value":"قابل مدیریت"},{"label":"Reinstall","value":"نصب مجدد سیستم‌عامل"}]'::jsonb
    WHEN 'special-personal-servers' THEN '[{"label":"Server","value":"منابع اختصاصی"},{"label":"Storage","value":"NVMe SSD"},{"label":"Access","value":"Root کامل"},{"label":"Operating systems","value":"Linux"},{"label":"Network","value":"IPv4 اختصاصی"},{"label":"Use case","value":"پروژه‌های پرترافیک و سرویس‌های اختصاصی"},{"label":"Support","value":"پشتیبانی اولویت‌دار"}]'::jsonb
    ELSE features
  END,
  is_active = TRUE,
  updated_at = NOW();

WITH catalog(
  slug, plan_name, price, storage_mb, ram_mb, cpu_cores, bandwidth_gb,
  websites, sort_order, support_status
) AS (
  VALUES
  ('python-host','پایه',390000,5120,1024,1,100,1,1,'پشتیبانی تیکتی'),
  ('python-host','استاندارد',690000,10240,2048,2,250,2,2,'پشتیبانی تیکتی'),
  ('python-host','حرفه‌ای',1190000,20480,4096,3,500,5,3,'پشتیبانی اولویت‌دار'),
  ('python-host','سازمانی',1990000,40960,8192,4,1000,10,4,'پشتیبانی ویژه'),
  ('nodejs-host','پایه',290000,5120,1024,1,100,1,1,'پشتیبانی تیکتی'),
  ('nodejs-host','استاندارد',490000,10240,2048,2,250,2,2,'پشتیبانی تیکتی'),
  ('nodejs-host','حرفه‌ای',890000,20480,4096,3,500,5,3,'پشتیبانی اولویت‌دار'),
  ('nodejs-host','سازمانی',1490000,40960,8192,4,1000,10,4,'پشتیبانی ویژه'),
  ('linux-host','پایه',190000,5120,1024,1,100,1,1,'پشتیبانی تیکتی'),
  ('linux-host','استاندارد',340000,10240,2048,2,250,3,2,'پشتیبانی تیکتی'),
  ('linux-host','حرفه‌ای',590000,20480,4096,3,500,8,3,'پشتیبانی اولویت‌دار'),
  ('linux-host','سازمانی',990000,40960,8192,4,1000,20,4,'پشتیبانی ویژه'),
  ('wordpress-host','پایه',149000,5120,1024,1,100,1,1,'پشتیبانی تیکتی'),
  ('wordpress-host','استاندارد',249000,10240,2048,2,250,3,2,'پشتیبانی تیکتی'),
  ('wordpress-host','حرفه‌ای',449000,20480,4096,3,500,8,3,'پشتیبانی اولویت‌دار'),
  ('wordpress-host','سازمانی',799000,40960,8192,4,1000,20,4,'پشتیبانی ویژه'),
  ('woocommerce-host','پایه',390000,10240,2048,2,150,1,1,'پشتیبانی تیکتی'),
  ('woocommerce-host','استاندارد',690000,20480,4096,3,300,1,2,'پشتیبانی تیکتی'),
  ('woocommerce-host','حرفه‌ای',1190000,40960,8192,4,600,1,3,'پشتیبانی اولویت‌دار'),
  ('woocommerce-host','سازمانی',1990000,81920,16384,6,1200,1,4,'پشتیبانی ویژه'),
  ('vps','پایه',490000,25600,2048,2,1000,1,1,'پشتیبانی تیکتی'),
  ('vps','استاندارد',790000,51200,4096,2,2000,1,2,'پشتیبانی تیکتی'),
  ('vps','حرفه‌ای',1390000,102400,8192,4,4000,1,3,'پشتیبانی اولویت‌دار'),
  ('vps','سازمانی',2490000,204800,16384,8,8000,1,4,'پشتیبانی ویژه'),
  ('special-personal-servers','پایه',1290000,40960,4096,2,1000,1,1,'پشتیبانی تیکتی'),
  ('special-personal-servers','استاندارد',2290000,81920,8192,4,2000,1,2,'پشتیبانی تیکتی'),
  ('special-personal-servers','حرفه‌ای',3990000,163840,16384,6,4000,1,3,'پشتیبانی اولویت‌دار'),
  ('special-personal-servers','سازمانی',6990000,327680,32768,8,8000,1,4,'پشتیبانی ویژه')
)
UPDATE plans pl SET
  price = c.price,
  currency = 'IRT',
  billing_period = 'monthly',
  storage_mb = c.storage_mb,
  ram_mb = c.ram_mb,
  cpu_cores = c.cpu_cores,
  bandwidth_gb = c.bandwidth_gb,
  websites = c.websites,
  support_status = c.support_status,
  is_configured = TRUE,
  is_active = TRUE,
  sort_order = c.sort_order,
  features = jsonb_build_object(
    'disk', 'NVMe SSD',
    'ssl', 'SSL رایگان',
    'backup', 'بکاپ روزانه',
    'security', 'فایروال و جداسازی حساب‌ها',
    'support', c.support_status,
    'billing', 'ماهانه',
    'fairUse', 'مصرف منصفانه مطابق شرایط سرویس',
    'recommendedFor', CASE c.sort_order
      WHEN 1 THEN 'پروژه‌های شخصی و وب‌سایت‌های تازه‌راه‌اندازی‌شده'
      WHEN 2 THEN 'وب‌سایت‌ها و اپلیکیشن‌های در حال رشد'
      WHEN 3 THEN 'کسب‌وکارها و پروژه‌های پرترافیک'
      ELSE 'سرویس‌های سازمانی و بارهای کاری سنگین'
    END,
    'runtime', CASE c.slug
      WHEN 'python-host' THEN 'Python 3.10–3.13'
      WHEN 'nodejs-host' THEN 'Node.js LTS'
      WHEN 'wordpress-host' THEN 'PHP 8.1–8.4'
      WHEN 'woocommerce-host' THEN 'PHP 8.1–8.4'
      WHEN 'vps' THEN 'Linux KVM'
      WHEN 'special-personal-servers' THEN 'Linux'
      ELSE 'Linux'
    END,
    'database', CASE
      WHEN c.slug IN ('python-host','nodejs-host') THEN 'PostgreSQL و MySQL'
      WHEN c.slug IN ('wordpress-host','woocommerce-host') THEN 'MariaDB'
      ELSE 'قابل نصب'
    END,
    'webServer', CASE
      WHEN c.slug IN ('wordpress-host','woocommerce-host') THEN 'LiteSpeed'
      ELSE 'Nginx'
    END,
    'productFeatures', CASE c.slug
      WHEN 'python-host' THEN jsonb_build_object(
        'frameworks', jsonb_build_array('Django', 'Flask', 'FastAPI'),
        'environment', 'Virtualenv',
        'packageManager', 'pip',
        'workerProcesses', GREATEST(2, c.cpu_cores * 2)
      )
      WHEN 'nodejs-host' THEN jsonb_build_object(
        'frameworks', jsonb_build_array('Express', 'NestJS'),
        'runtime', 'Node.js LTS',
        'processManager', 'PM2',
        'packageManagers', jsonb_build_array('npm', 'pnpm')
      )
      WHEN 'linux-host' THEN jsonb_build_object(
        'distribution', 'Ubuntu / Debian',
        'shellAccess', 'SSH',
        'webServer', 'Nginx',
        'fileTransfer', jsonb_build_array('SFTP', 'SCP')
      )
      WHEN 'wordpress-host' THEN jsonb_build_object(
        'cms', 'WordPress',
        'phpVersions', jsonb_build_array('8.1', '8.2', '8.3', '8.4'),
        'database', 'MariaDB',
        'cache', 'LiteSpeed Cache'
      )
      WHEN 'woocommerce-host' THEN jsonb_build_object(
        'platform', 'WooCommerce',
        'phpVersions', jsonb_build_array('8.1', '8.2', '8.3', '8.4'),
        'database', 'MariaDB',
        'storeFeatures', jsonb_build_array('Product catalog', 'Cart', 'Checkout', 'Order management')
      )
      WHEN 'vps' THEN jsonb_build_object(
        'virtualization', 'KVM',
        'rootAccess', TRUE,
        'operatingSystems', jsonb_build_array('Ubuntu', 'Debian', 'AlmaLinux'),
        'ipv4', 1
      )
      WHEN 'special-personal-servers' THEN jsonb_build_object(
        'serverClass', 'Personal server',
        'dedicatedResources', TRUE,
        'rootAccess', TRUE,
        'operatingSystems', jsonb_build_array('Ubuntu', 'Debian', 'AlmaLinux'),
        'ipv4', 1
      )
      ELSE '{}'::jsonb
    END
  ),
  updated_at = NOW()
FROM catalog c
JOIN products p ON p.slug = c.slug
WHERE pl.product_id = p.id AND pl.name = c.plan_name;

CREATE TABLE payment_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount >= 0),
  currency VARCHAR(3) NOT NULL DEFAULT 'IRT',
  status VARCHAR(20) NOT NULL DEFAULT 'INITIATED'
    CHECK (status IN ('INITIATED', 'SUCCEEDED', 'FAILED')),
  gateway_reference VARCHAR(64) NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_payment_transactions_user ON payment_transactions(user_id, created_at DESC);
CREATE INDEX idx_payment_transactions_order ON payment_transactions(order_id);
CREATE UNIQUE INDEX idx_one_pending_payment_per_order
  ON payment_transactions(order_id) WHERE status = 'INITIATED';

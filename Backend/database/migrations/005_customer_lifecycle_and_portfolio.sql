-- Expand the customer world with independent projects and durable customer state.
CREATE TABLE bot_memories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES hosting_bots(id) ON DELETE CASCADE,
  memory_type VARCHAR(32) NOT NULL,
  content TEXT NOT NULL,
  importance SMALLINT NOT NULL DEFAULT 3 CHECK (importance BETWEEN 1 AND 5),
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_bot_memories_bot_importance ON bot_memories(bot_id, importance DESC, created_at DESC);

CREATE TABLE bot_wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES hosting_bots(id) ON DELETE CASCADE,
  amount NUMERIC(14,2) NOT NULL,
  balance_after NUMERIC(14,2) NOT NULL CHECK (balance_after >= 0),
  transaction_type VARCHAR(24) NOT NULL CHECK (transaction_type IN ('TOP_UP','PURCHASE','RENEWAL','REFUND')),
  description VARCHAR(240) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_bot_wallet_transactions_bot ON bot_wallet_transactions(bot_id, created_at DESC);

CREATE TABLE bot_support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES hosting_bots(id) ON DELETE CASCADE,
  subject VARCHAR(180) NOT NULL,
  body TEXT NOT NULL,
  priority VARCHAR(10) NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW','NORMAL','HIGH')),
  status VARCHAR(16) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN','ANSWERED','CLOSED')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_bot_support_tickets_status ON bot_support_tickets(status, created_at DESC);

CREATE TABLE bot_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES hosting_bots(id) ON DELETE CASCADE,
  product_name VARCHAR(140) NOT NULL,
  plan_name VARCHAR(100) NOT NULL,
  amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('PENDING','ACTIVE','CANCELLED')),
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX idx_bot_orders_bot_created ON bot_orders(bot_id, created_at DESC);

INSERT INTO bot_memories (bot_id, memory_type, content, importance)
SELECT id, 'preference', 'برای تصمیم‌های زیرساختی ابتدا پایداری و تجربه مشتری را بررسی کن؛ قبل از خرید هزینه ماهانه را با بودجه مقایسه کن.', 5
FROM hosting_bots WHERE slug = 'nika-studio'
UNION ALL
SELECT id, 'preference', 'در زمان افزایش بازدید فروشگاه، سرعت و پایداری checkout اولویت بالاتری از طراحی ظاهری دارد.', 5
FROM hosting_bots WHERE slug = 'arman-commerce'
UNION ALL
SELECT id, 'project', 'محصول AiFaster باید قابل توسعه باشد؛ نسخه اولیه را کوچک نگه دار و بر اساس بازخورد کاربران بهبود بده.', 5
FROM hosting_bots WHERE slug = 'mina-labs';

-- A wider portfolio: each site is independently addressable and uses its own content/theme.
INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'nika-portfolio', 'nika-portfolio.example', 'personal', 'Nika Rahimi', 'طراحی محصول و تجربه‌های دیجیتال',
 '{"accent":"#b77b54","background":"#f5f0e9","surface":"#fffaf4","font":"editorial"}'::jsonb,
 '{"eyebrow":"PRODUCT DESIGNER · PORTFOLIO","heroTitle":"طراحی با معنا، ساختن با دقت.","heroText":"مطالعه موردی پروژه‌های محصول، تجربه کاربری و سیستم‌های طراحی.","primaryAction":"مشاهده مطالعه‌های موردی","sections":[{"title":"طراحی محصول","text":"از کشف مسئله و تحقیق کاربر تا نمونه‌سازی و تحویل محصول."},{"title":"سیستم‌های طراحی","text":"ساخت زبان بصری منسجم برای تیم‌ها و محصولات در حال رشد."}],"services":["Product Design","UX Research","Design Systems"],"contact":"nika@novastudio.example"}'::jsonb
FROM hosting_bots WHERE slug='nika-studio'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'studio-journal', 'journal.novastudio.example', 'blog', 'Studio Journal', 'یادداشت‌هایی درباره طراحی، محصول و ساختن',
 '{"accent":"#3e806d","background":"#f4f7f3","surface":"#ffffff","font":"editorial"}'::jsonb,
 '{"eyebrow":"NOTES FROM THE STUDIO","heroTitle":"فرایند ساختن را جدی بگیریم.","heroText":"یادداشت‌های کوتاه تیم درباره تصمیم‌های طراحی، ابزارها و تجربه‌های پروژه‌ای.","primaryAction":"خواندن یادداشت‌ها","sections":[{"title":"طراحی مسئولانه","text":"چطور محصولاتی بسازیم که برای آدم‌ها قابل فهم و قابل استفاده باشند."},{"title":"پشت صحنه پروژه‌ها","text":"درس‌هایی که از آزمون، بازخورد و اصلاح مداوم می‌گیریم."}],"features":["طراحی محصول","تجربه کاربری","فرایند تیمی"],"contact":"hello@novastudio.example"}'::jsonb
FROM hosting_bots WHERE slug='nika-studio'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'rosha-living', 'living.roshamarket.example', 'ecommerce', 'روشا لیوینگ', 'برای خانه‌ای گرم‌تر و ساده‌تر',
 '{"accent":"#b36b42","background":"#fbf7f1","surface":"#ffffff","font":"rounded"}'::jsonb,
 '{"eyebrow":"ROSHĀ LIVING","heroTitle":"جزئیات کوچک، حس خوب خانه.","heroText":"مجموعه‌ای منتخب از لوازم خانه، دکور و وسایل کاربردی روزمره.","primaryAction":"دیدن کالکشن","sections":[{"title":"انتخاب باکیفیت","text":"محصولاتی با طراحی کاربردی و کیفیت قابل اتکا."},{"title":"خرید آسان","text":"اطلاعات روشن محصول و پیگیری ساده سفارش."}],"products":[{"name":"گلدان سرامیکی آوین","price":"۷۸۰٬۰۰۰ تومان","category":"دکور"},{"name":"چراغ مطالعه نوا","price":"۱٬۴۵۰٬۰۰۰ تومان","category":"روشنایی"},{"name":"ظرف سرو مینیمال","price":"۵۲۰٬۰۰۰ تومان","category":"آشپزخانه"}],"contact":"support@roshamarket.example"}'::jsonb
FROM hosting_bots WHERE slug='arman-commerce'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'rosha-notes', 'notes.roshamarket.example', 'blog', 'راهنمای روشا', 'راهنمای انتخاب و نگهداری محصولات',
 '{"accent":"#477b6a","background":"#f3f7f5","surface":"#ffffff","font":"modern"}'::jsonb,
 '{"eyebrow":"ROSHĀ NOTES","heroTitle":"انتخاب بهتر از شناخت شروع می‌شود.","heroText":"راهنماهای خرید، معرفی متریال و ایده‌هایی برای استفاده بهتر از محصولات.","primaryAction":"مطالعه راهنماها","sections":[{"title":"راهنمای خرید","text":"قبل از انتخاب، ویژگی‌های مهم هر محصول را بشناسید."},{"title":"نگهداری بهتر","text":"روش‌های ساده برای افزایش عمر محصولات روزمره."}],"features":["راهنمای خرید","خانه و زندگی","نگهداری محصول"],"contact":"support@roshamarket.example"}'::jsonb
FROM hosting_bots WHERE slug='arman-commerce'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'aifaster-docs', 'docs.aifaster.ir', 'blog', 'AiFaster Docs', 'راهنمای استفاده و مستندات توسعه‌دهندگان',
 '{"accent":"#5d83e8","background":"#f6f8fc","surface":"#ffffff","font":"modern"}'::jsonb,
 '{"eyebrow":"DOCUMENTATION","heroTitle":"از اولین درخواست تا محصول کامل.","heroText":"راهنمای شروع سریع، نمونه‌های API و توضیح قابلیت‌های فضای کاری AiFaster.","primaryAction":"شروع مطالعه","sections":[{"title":"شروع سریع","text":"با چند مرحله ساده اولین گفتگوی خود را بسازید."},{"title":"راهنمای API","text":"ساختار درخواست‌ها، پاسخ‌ها و مدیریت نشست‌ها."}],"features":["Quickstart","API Reference","Examples"],"contact":"team@aifaster.ir"}'::jsonb
FROM hosting_bots WHERE slug='mina-labs'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'aifaster-labs', 'labs.aifaster.ir', 'saas', 'AiFaster Labs', 'آزمایشگاه ابزارهای هوشمند برای سازندگان',
 '{"accent":"#9b77f2","background":"#111126","surface":"#1d1b3a","font":"modern"}'::jsonb,
 '{"eyebrow":"AIFASTER LABS","heroTitle":"ابزارهای کوچک برای کارهای بزرگ.","heroText":"نمونه‌های آزمایشی و ابزارهای سبک برای توسعه‌دهندگان و تیم‌های محصول.","primaryAction":"مشاهده ابزارها","sections":[{"title":"Prompt Studio","text":"ساخت، مقایسه و نگهداری الگوهای پرامپت."},{"title":"Code Companion","text":"کمک به مرور و توضیح قطعه‌کدها."}],"features":["Prompt Studio","Code Companion","API Playground"],"contact":"labs@aifaster.ir"}'::jsonb
FROM hosting_bots WHERE slug='mina-labs'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'aifaster-status', 'status.aifaster.ir', 'saas', 'AiFaster Status', 'وضعیت سرویس‌ها و رخدادهای عملیاتی',
 '{"accent":"#24a67a","background":"#f3f7f6","surface":"#ffffff","font":"modern"}'::jsonb,
 '{"eyebrow":"SYSTEM STATUS","heroTitle":"شفافیت در وضعیت سرویس.","heroText":"نمای وضعیت سرویس‌های اصلی، نگهداری برنامه‌ریزی‌شده و تاریخچه رخدادها.","primaryAction":"بررسی سرویس‌ها","sections":[{"title":"API","text":"وضعیت دسترسی و پاسخ‌گویی API."},{"title":"Workspace","text":"وضعیت فضای کاری و نشست‌ها."}],"features":["API","Workspace","Scheduled maintenance"],"contact":"status@aifaster.ir"}'::jsonb
FROM hosting_bots WHERE slug='mina-labs'
ON CONFLICT (slug) DO NOTHING;

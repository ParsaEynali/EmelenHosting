CREATE TABLE hosting_bots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug VARCHAR(80) NOT NULL UNIQUE,
  display_name VARCHAR(120) NOT NULL,
  email VARCHAR(255) NOT NULL UNIQUE,
  company VARCHAR(160) NOT NULL,
  industry VARCHAR(100) NOT NULL,
  persona JSONB NOT NULL DEFAULT '{}'::jsonb,
  preferences JSONB NOT NULL DEFAULT '{}'::jsonb,
  wallet_balance NUMERIC(14, 2) NOT NULL DEFAULT 2500000 CHECK (wallet_balance >= 0),
  status VARCHAR(16) NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'PAUSED')),
  mood VARCHAR(40) NOT NULL DEFAULT 'focused',
  current_goal TEXT NOT NULL DEFAULT '',
  last_action_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bot_sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES hosting_bots(id) ON DELETE CASCADE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  domain VARCHAR(255) NOT NULL UNIQUE,
  site_type VARCHAR(24) NOT NULL CHECK (site_type IN ('personal', 'ecommerce', 'saas', 'blog', 'ai-product')),
  title VARCHAR(180) NOT NULL,
  tagline VARCHAR(260) NOT NULL DEFAULT '',
  theme JSONB NOT NULL DEFAULT '{}'::jsonb,
  content JSONB NOT NULL DEFAULT '{}'::jsonb,
  published BOOLEAN NOT NULL DEFAULT TRUE,
  visits BIGINT NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bot_ai_agents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES hosting_bots(id) ON DELETE CASCADE,
  slug VARCHAR(100) NOT NULL UNIQUE,
  domain VARCHAR(255) NOT NULL UNIQUE,
  display_name VARCHAR(120) NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  model_name VARCHAR(100) NOT NULL DEFAULT 'AIFaster Core 1.0',
  personality JSONB NOT NULL DEFAULT '{}'::jsonb,
  status VARCHAR(16) NOT NULL DEFAULT 'ONLINE' CHECK (status IN ('ONLINE', 'MAINTENANCE', 'OFFLINE')),
  commands JSONB NOT NULL DEFAULT '["/help","/about","/status","/models","/chat","/history","/clear"]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bot_activity (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  bot_id UUID NOT NULL REFERENCES hosting_bots(id) ON DELETE CASCADE,
  event_type VARCHAR(40) NOT NULL,
  summary VARCHAR(300) NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE bot_ai_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  agent_id UUID NOT NULL REFERENCES bot_ai_agents(id) ON DELETE CASCADE,
  session_id UUID NOT NULL,
  role VARCHAR(12) NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_hosting_bots_status_action ON hosting_bots(status, last_action_at);
CREATE INDEX idx_bot_sites_published_slug ON bot_sites(published, slug);
CREATE INDEX idx_bot_activity_bot_created ON bot_activity(bot_id, created_at DESC);
CREATE INDEX idx_bot_ai_messages_session ON bot_ai_messages(agent_id, session_id, created_at);

INSERT INTO hosting_bots (slug, display_name, email, company, industry, persona, preferences, wallet_balance, mood, current_goal)
VALUES
('nika-studio', 'نیکا رحیمی', 'nika@novastudio.example', 'Nova Studio', 'طراحی و توسعه وب',
 '{"age":27,"role":"بنیان‌گذار و طراح محصول","personality":"خلاق، دقیق، خوش‌قول و کمی کمال‌گرا","communication":"محترمانه و جزئی‌نگر","background":"پیش از راه‌اندازی استودیو، چند سال در تیم‌های طراحی محصول کار کرده است.","decisionStyle":"کیفیت و تجربه کاربری را به قیمت پایین ترجیح می‌دهد."}'::jsonb,
 '{"preferredStack":["React","TypeScript","Node.js"],"priority":"uptime","supportStyle":"شرح دقیق مشکل همراه با تصویر"}'::jsonb,
 4200000, 'creative', 'انتشار نسخه جدید وب‌سایت استودیو'),
('arman-commerce', 'آرمان وثوق', 'arman@roshamarket.example', 'Rosha Market', 'فروشگاه آنلاین',
 '{"age":32,"role":"مدیر فروشگاه اینترنتی","personality":"عمل‌گرا، پیگیر و حساس به زمان پاسخ‌گویی","communication":"کوتاه، مستقیم و نتیجه‌محور","background":"فروشگاهش را از شبکه‌های اجتماعی شروع کرده و حالا در حال توسعه فروش مستقیم است.","decisionStyle":"پایداری و سرعت سایت برایش از امکانات تزئینی مهم‌تر است."}'::jsonb,
 '{"preferredStack":["WooCommerce","PHP","MariaDB"],"priority":"performance","supportStyle":"درخواست پاسخ سریع و قابل اجرا"}'::jsonb,
 6800000, 'busy', 'بهبود سرعت صفحه محصولات و فرایند خرید'),
('mina-labs', 'مینا فرهمند', 'mina@aifaster.example', 'AIFaster Labs', 'هوش مصنوعی و نرم‌افزار',
 '{"age":29,"role":"هم‌بنیان‌گذار محصول AI","personality":"کنجکاو، تحلیل‌گر و مستقل","communication":"فنی، روشن و همراه با مثال","background":"روی ابزارهای هوش مصنوعی سبک و کاربردی برای توسعه‌دهندگان کار می‌کند.","decisionStyle":"ابتدا نمونه اولیه می‌سازد و بعد بر اساس بازخورد توسعه می‌دهد."}'::jsonb,
 '{"preferredStack":["Python","FastAPI","PostgreSQL"],"priority":"reliability","supportStyle":"گزارش فنی و شفاف"}'::jsonb,
 9100000, 'focused', 'راه‌اندازی عمومی دستیار AiFaster');

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'nova-studio', 'novastudio.example', 'personal', 'Nova Studio', 'طراحی دیجیتال با دقت در جزئیات',
 '{"accent":"#7567f8","background":"#0d1020","surface":"#171b31","font":"modern"}'::jsonb,
 '{"eyebrow":"INDEPENDENT DIGITAL STUDIO","heroTitle":"ایده‌های خوب، تجربه‌های ماندگار می‌سازند.","heroText":"ما برای برندهایی که به جزئیات اهمیت می‌دهند، وب‌سایت و محصولات دیجیتال طراحی و توسعه می‌کنیم.","primaryAction":"مشاهده پروژه‌ها","sections":[{"title":"از ایده تا محصول","text":"استراتژی، طراحی تجربه کاربری و توسعه فرانت‌اند در یک مسیر منسجم."},{"title":"کارهای منتخب","text":"طراحی وب‌سایت، داشبوردهای مدیریتی و هویت دیجیتال برای کسب‌وکارهای در حال رشد."}],"services":["طراحی محصول","توسعه وب","هویت بصری دیجیتال"],"contact":"hello@novastudio.example"}'::jsonb
FROM hosting_bots WHERE slug = 'nika-studio'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'rosha-market', 'roshamarket.example', 'ecommerce', 'روشا مارکت', 'انتخاب‌های روزمره، با سلیقه‌ای تازه',
 '{"accent":"#e66c48","background":"#fffaf6","surface":"#ffffff","font":"rounded"}'::jsonb,
 '{"eyebrow":"ROSHĀ MARKET","heroTitle":"چیزهای خوب، برای روزهای بهتر.","heroText":"مجموعه‌ای از کالاهای کاربردی و خوش‌ساخت؛ با انتخابی ساده و خریدی مطمئن.","primaryAction":"دیدن محصولات","sections":[{"title":"انتخاب‌های محبوب","text":"محصولات پرطرفدار این هفته با توضیحات کامل و تصاویر دقیق."},{"title":"ارسال و پشتیبانی","text":"پیگیری سفارش و پاسخ‌گویی روشن در تمام مراحل خرید."}],"products":[{"name":"چراغ رومیزی آوید","price":"۱٬۲۸۰٬۰۰۰ تومان","category":"خانه"},{"name":"کیف روزمره رها","price":"۹۸۰٬۰۰۰ تومان","category":"اکسسوری"},{"name":"ماگ سرامیکی موج","price":"۳۶۰٬۰۰۰ تومان","category":"خانه"}],"contact":"support@roshamarket.example"}'::jsonb
FROM hosting_bots WHERE slug = 'arman-commerce'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_sites (bot_id, slug, domain, site_type, title, tagline, theme, content)
SELECT id, 'aifaster-ir', 'aifaster.ir', 'ai-product', 'AiFaster', 'یک دستیار هوشمند، سریع و همیشه در دسترس',
 '{"accent":"#6c7cff","background":"#090d1c","surface":"#121a31","font":"modern"}'::jsonb,
 '{"eyebrow":"AIFASTER · AI WORKSPACE","heroTitle":"فکر کن. بساز. سریع‌تر پیش برو.","heroText":"AiFaster برای تبدیل سؤال‌های پیچیده به قدم‌های روشن ساخته شده؛ از ایده‌پردازی تا کمک در کدنویسی و یادگیری.","primaryAction":"گفتگو با AiFaster","sections":[{"title":"پاسخ‌های روشن","text":"مفاهیم را مرحله‌به‌مرحله توضیح می‌دهد و برای تصمیم‌های فنی مسیر پیشنهاد می‌کند."},{"title":"همراه توسعه‌دهنده","text":"برای طراحی API، مرور کد و ساخت نمونه‌های اولیه در کنار شماست."},{"title":"فضای کاری متمرکز","text":"دستورهای کوتاه برای بررسی وضعیت، مدل‌ها و مدیریت گفتگو."}],"features":["گفتگوی متنی","راهنمای برنامه‌نویسی","دستورهای سریع","تاریخچه گفتگو"],"contact":"team@aifaster.ir","aiSlug":"aifaster"}'::jsonb
FROM hosting_bots WHERE slug = 'mina-labs'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_ai_agents (bot_id, slug, domain, display_name, description, model_name, personality)
SELECT id, 'aifaster', 'api.aifaster.ir', 'AiFaster', 'دستیار هوشمند برای یادگیری، برنامه‌نویسی و ایده‌پردازی.', 'AIFaster Core 1.0',
 '{"tone":"دوستانه، دقیق و فنی","specialties":["برنامه‌نویسی","طراحی نرم‌افزار","یادگیری فناوری"],"intro":"سلام! من AiFaster هستم. بگو روی چه چیزی کار می‌کنی تا با هم جلو برویم."}'::jsonb
FROM hosting_bots WHERE slug = 'mina-labs'
ON CONFLICT (slug) DO NOTHING;

INSERT INTO bot_activity (bot_id, event_type, summary, details)
SELECT id, 'site_published', 'وب‌سایت Nova Studio منتشر شد.', '{"domain":"novastudio.example","site":"nova-studio"}'::jsonb
FROM hosting_bots WHERE slug = 'nika-studio';
INSERT INTO bot_activity (bot_id, event_type, summary, details)
SELECT id, 'store_updated', 'فهرست محصولات روشا مارکت به‌روزرسانی شد.', '{"domain":"roshamarket.example","products":3}'::jsonb
FROM hosting_bots WHERE slug = 'arman-commerce';
INSERT INTO bot_activity (bot_id, event_type, summary, details)
SELECT id, 'ai_deployed', 'AiFaster با موفقیت منتشر شد.', '{"domain":"aifaster.ir","agent":"aifaster"}'::jsonb
FROM hosting_bots WHERE slug = 'mina-labs';

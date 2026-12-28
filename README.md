# EmelenHosting

پلتفرم میزبانی وب ElemenHost با معماری PERN، رابط کاربری فارسی RTL و API واقعی برای کاربران و مدیران.

## امکانات

- هفت سرویس: Python Host، Node.js Host، Linux Host، WordPress Host، WooCommerce Host، VPS و Special Personal Servers
- چهار پلن برای هر محصول و صفحه مقایسه منابع
- ثبت‌نام، ورود، JWT، refresh token با چرخش و بازیابی رمز عبور
- سفارش، پرداخت آزمایشی، ساخت سرویس، تیکت پشتیبانی، مقالات Markdown و اعلان‌ها
- پنل مدیریت برای کاربران، محصولات، پلن‌ها، سفارش‌ها، سرویس‌ها، مقالات، تیکت‌ها و تنظیمات سایت
- PostgreSQL با migrationهای SQL و کوئری‌های parameterized
- طراحی Responsive و RTL، SEO پویا، sitemap و robots.txt

Prisma استفاده نشده است؛ مدیریت دیتابیس با `pg` و فایل‌های SQL انجام می‌شود که با انتخاب اختیاری ORM در نیازمندی‌ها سازگار است.

## ساختار

```text
EmelenHosting/
├── FrontEnd/
│   ├── public/
│   ├── scripts/generate-seo.mjs
│   ├── src/
│   │   ├── components/
│   │   ├── contexts/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── types/
│   │   └── utils/
│   ├── .env.example
│   ├── package.json
│   └── vite.config.ts
├── Backend/
│   ├── database/migrations/
│   ├── src/
│   │   ├── config/
│   │   ├── database/
│   │   ├── middleware/
│   │   ├── routes/
│   │   ├── types/
│   │   ├── utils/
│   │   └── validators/
│   ├── tests/
│   ├── .env.example
│   └── package.json
├── .gitignore
└── README.md
```

## پیش‌نیازها

- Node.js 22 یا بالاتر
- npm
- PostgreSQL 16 یا بالاتر

## اجرای Backend

```bash
cd Backend
cp .env.example .env
npm install
```

در `.env` مقدار واقعی `DATABASE_URL` و یک `JWT_SECRET` تصادفی با حداقل ۳۲ کاراکتر قرار دهید. سپس:

```bash
npm run db:migrate
npm run dev
```

API به‌صورت پیش‌فرض روی `http://127.0.0.1:5000` گوش می‌دهد. health check:

```bash
curl http://127.0.0.1:5000/api/health
```

## اجرای Frontend

```bash
cd FrontEnd
cp .env.example .env
npm install
```

مقدار `VITE_API_URL` را روی آدرس API و `VITE_SITE_URL` را روی دامنه واقعی سایت تنظیم کنید. سپس:

```bash
npm run dev
```

رابط کاربری روی `http://127.0.0.1:5173` اجرا می‌شود. پراکسی Vite مسیر `/api` را به Backend ارسال می‌کند.

## ساخت اولین مدیر از ترمینال

ابتدا حساب موردنظر باید از طریق فرم ثبت‌نام سایت ساخته و فعال شده باشد. سپس از پوشه `Backend` اجرا کنید:

```bash
npm run admin:create
```

اسکریپت ایمیل حساب ثبت‌شده را می‌پرسد، نام و ایمیل را برای بازبینی نشان می‌دهد و فقط با واردکردن دقیق `PROMOTE` نقش آن حساب را از `USER` به `ADMIN` تغییر می‌دهد. رمز عبور دریافت یا چاپ نمی‌شود. پس از ارتقا، مدیر باید از حساب خارج شود و دوباره وارد شود.

این ابزار حساب جدید یا رمز عبور ایجاد نمی‌کند؛ ابتدا ثبت‌نام معمولی انجام دهید. هیچ رمز عبور یا حساب مدیر پیش‌فرضی در repository وجود ندارد.

## کاتالوگ و قیمت‌های اولیه

Migration شماره 002 کاتالوگ اولیه را با قیمت‌های نمونه ماهانه به تومان، منابع مشخص، امکانات فنی و پلن‌های فعال مقداردهی می‌کند. این ارقام برای راه‌اندازی و تست فروشگاه هستند و پیش از فروش واقعی باید با هزینه دیتاسنتر، ظرفیت و سیاست تجاری شرکت تطبیق داده شوند. ویرایش پلن‌ها از مسیر `/admin/plans` انجام می‌شود.

## درگاه پرداخت آزمایشی

درگاه داخلی فقط برای تست چرخه سفارش و پرداخت طراحی شده و به شبکه بانکی یا شتاب متصل نیست؛ هیچ وجهی جابه‌جا نمی‌شود و هیچ اطلاعات کارت بانکی دریافت یا ذخیره نمی‌شود.

در فایل `Backend/.env` فقط در محیط توسعه مقدار زیر را فعال کنید:

```env
PAYMENT_SIMULATION_ENABLED=true
```

این قابلیت در `NODE_ENV=production` به‌صورت قطعی مسدود است. پس از ثبت سفارش، کاربر به `/payment/:orderId` هدایت می‌شود و می‌تواند نتیجه موفق یا ناموفق آزمایشی را ثبت کند. تراکنش‌ها در جدول `payment_transactions` ذخیره می‌شوند و تغییر وضعیت سفارش به `PAID` داخل تراکنش دیتابیس انجام می‌شود.

برای دریافت پول واقعی باید یک درگاه رسمی و تأیید callback امضاشده از ارائه‌دهنده پرداخت پیاده‌سازی شود.

## دیتابیس و migration

فایل‌های SQL در `Backend/database/migrations` به‌ترتیب نام اجرا می‌شوند. اجرای هر فایل در تراکنش ثبت می‌شود و نام آن در جدول `schema_migrations` نگهداری می‌گردد. برای تغییر schema، یک فایل SQL جدید با شماره بالاتر اضافه کنید.

## API اصلی

- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/refresh`
- `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`
- `GET /api/products`, `GET /api/products/:slug`
- `GET /api/articles`, `GET /api/articles/:slug`
- `POST /api/account/orders`, `GET /api/account/orders/mine`
- `POST /api/account/payments/orders/:orderId/simulated`, `POST /api/account/payments/:paymentId/complete`
- `GET /api/account/services/mine`
- `POST /api/account/tickets`, `GET /api/account/tickets/mine`
- `GET /api/account/notifications/mine`
- `GET /api/admin/stats`, `GET /api/admin/users`, `GET /api/admin/plans`
- `PATCH /api/admin/plans/:id`, `PATCH /api/admin/orders/:id/status`

همه مسیرهای حساب و مدیریت به توکن معتبر نیاز دارند؛ مسیرهای مدیریت همچنین نقش `ADMIN` را بررسی می‌کنند.

## امنیت

- هش رمز عبور با bcrypt
- اعتبارسنجی ورودی‌ها با Zod
- Access token کوتاه‌مدت و refresh token با چرخش و ابطال
- Helmet، CORS با مبادی مجاز و Rate Limiting
- کوئری‌های parameterized برای جلوگیری از SQL Injection
- پاسخ خطای عمومی بدون Stack Trace
- عدم ذخیره Secret در repository

## تست و بررسی

```bash
cd Backend
npm test
npm run build

cd ../FrontEnd
npm run lint
npm run build
```

BuildFrontend شامل TypeScript، Vite و تولید `robots.txt` و `sitemap.xml` است. صفحات با lazy loading تقسیم می‌شوند.

## نسخه Production

Backend:

```bash
cd Backend
npm run build
npm start
```

Frontend:

```bash
cd FrontEnd
VITE_SITE_URL=https://your-domain.example npm run build
```

خروجی Frontend در `FrontEnd/dist` قرار می‌گیرد. برای انتشار، آن را روی هاست استاتیک قرار دهید و `VITE_API_URL` و `VITE_SITE_URL` را پیش از build با مقادیر واقعی جایگزین کنید. دامنه `example.invalid` فقط placeholder است.


## فضای اختصاصی سرویس‌ها

- پس از پرداخت موفق، سفارش به وضعیت `PAID` می‌رود و رکورد سرویس فعال به‌صورت خودکار و در همان تراکنش دیتابیس ساخته می‌شود.
- Migration شماره 003 برای سفارش‌های پرداخت‌شده قبلی نیز سرویس ایجاد می‌کند و فضای مدیریتی آن‌ها را مقداردهی اولیه می‌کند.
- مسیر `/service/:serviceId` فضای اختصاصی مستقل هر سرویس است و فقط مالک همان سرویس به آن دسترسی دارد.
- پنل شامل مدیریت فایل، پایگاه داده، دامنه و DNS، ایمیل، FTP، Runtime، SSL، بکاپ، مصرف منابع و وظایف زمان‌بندی‌شده است.
- برای VPS و سرورهای شخصی، ترمینال Linux با خروجی‌های ازپیش‌تعریف‌شده در دسترس است. فرمان‌ها به shell سیستم‌عامل ارسال نمی‌شوند و هیچ پردازه یا فایل واقعی روی میزبان اجرا یا تغییر نمی‌کند.
- پرداخت و فضای مدیریت سرویس هر دو در تب مستقل مرورگر باز می‌شوند.

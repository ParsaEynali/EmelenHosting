import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';

export function AboutPage() {
  return (
    <div className="container page-narrow">
      <Seo
        title="درباره ما"
        description="آشنایی با ElemenHost و رویکرد ما در ارائه خدمات میزبانی وب."
      />
      <span className="eyebrow">درباره ElemenHost</span>
      <h1>تخصص فنی در کنار پشتیبانی مسئولانه</h1>
      <p className="lead">
        ElemenHost برای ارائه میزبانی پایدار، امن و قابل توسعه شکل گرفته است. ما
        معتقدیم انتخاب هاست باید بر اساس نیاز واقعی پروژه و شفافیت منابع انجام
        شود.
      </p>
      <div className="card content-card">
        <h2>رویکرد ما</h2>
        <p>
          ارائه سرویس‌های Python، Node.js، Linux، WordPress، WooCommerce، VPS و
          سرورهای شخصی ویژه با تمرکز بر عملکرد، امنیت و نگهداری آسان.
        </p>
        <h2>شفافیت</h2>
        <p>
          قیمت و منابع هر پلن پیش از فعال‌شدن سفارش، توسط شرکت تنظیم و در صفحه
          محصول نمایش داده می‌شود. هیچ تعهد تجاری بدون اطلاع‌رسانی در سایت درج
          نمی‌شود.
        </p>
      </div>
    </div>
  );
}

export function ServicesPage() {
  return (
    <div className="container">
      <Seo
        title="خدمات"
        description="خدمات میزبانی وب، VPS و سرورهای شخصی ElemenHost."
        path="/services"
      />
      <div className="section-heading">
        <span className="eyebrow">خدمات ما</span>
        <h1>زیرساختی متناسب با هر پروژه</h1>
        <p>
          از هاست اشتراکی تا سرور مجازی و پیکربندی شخصی، سرویس مناسب پروژه خود
          را انتخاب کنید.
        </p>
      </div>
      <div className="grid grid-3">
        <article className="card">
          <h2>میزبانی برنامه‌نویسی</h2>
          <p>
            محیط‌های اختصاصی برای Python و Node.js با پشتیبانی از فریم‌ورک‌ها و
            npm.
          </p>
          <Link to="/products/python-host">هاست Python</Link>{' '}
          <Link to="/products/nodejs-host">هاست Node.js</Link>
        </article>
        <article className="card">
          <h2>میزبانی وب‌سایت</h2>
          <p>هاست Linux و WordPress با تمرکز بر سرعت، امنیت و سهولت مدیریت.</p>
          <Link to="/products/linux-host">هاست Linux</Link>{' '}
          <Link to="/products/wordpress-host">هاست WordPress</Link>
        </article>
        <article className="card">
          <h2>سرور و فروشگاه</h2>
          <p>
            VPS برای دسترسی Root و هاست WooCommerce برای فروشگاه‌های آنلاین.
          </p>
          <Link to="/products/vps">VPS</Link>{' '}
          <Link to="/products/woocommerce-host">WooCommerce</Link>
        </article>
      </div>
      <div className="card content-card">
        <h2>سرور شخصی ویژه</h2>
        <p>برای نیازهای خاص، پیکربندی سرور شخصی را با تیم ما بررسی کنید.</p>
        <Link className="button" to="/products/special-personal-servers">
          مشاهده سرویس
        </Link>
      </div>
    </div>
  );
}

const faqs = [
  {
    q: 'چطور پلن مناسب را انتخاب کنیم؟',
    a: 'نوع پروژه، تعداد بازدیدکننده هم‌زمان، حجم داده و نیاز به دسترسی Root را مشخص کنید. صفحه مقایسه پلن‌ها منابع هر گزینه را نشان می‌دهد.',
  },
  {
    q: 'آیا امکان ارتقا پلن وجود دارد؟',
    a: 'بله. پس از رشد پروژه می‌توانید با تیم پشتیبانی برای ارتقا منابع هماهنگ کنید.',
  },
  {
    q: 'اطلاعات قیمت و منابع از کجا قابل مشاهده است؟',
    a: 'در صفحه هر محصول و بخش مقایسه پلن‌ها. تا زمانی که شرکت مقدار واقعی را تنظیم نکرده باشد، مقدار «تعیین می‌شود» نمایش داده می‌شود.',
  },
  {
    q: 'برای دریافت پشتیبانی چه کنیم؟',
    a: 'پس از ورود به حساب کاربری، از بخش تیکت‌های پشتیبانی درخواست خود را ثبت کنید.',
  },
];

export function FaqPage() {
  return (
    <div className="container page-narrow">
      <Seo
        title="سؤالات متداول"
        description="پاسخ سؤالات رایج درباره خدمات و پلن‌های ElemenHost."
        path="/faq"
      />
      <span className="eyebrow">راهنمای سریع</span>
      <h1>سؤالات متداول</h1>
      <div className="accordion-list">
        {faqs.map((faq) => (
          <details className="card accordion" key={faq.q}>
            <summary>{faq.q}</summary>
            <p>{faq.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

export function TermsPage() {
  return (
    <div className="container page-narrow">
      <Seo
        title="قوانین و مقررات"
        description="قوانین و مقررات استفاده از خدمات ElemenHost."
        path="/terms"
      />
      <h1>قوانین و مقررات</h1>
      <div className="card content-card">
        <h2>استفاده از سرویس</h2>
        <p>
          کاربر مسئول ارائه اطلاعات صحیح، امنیت حساب و استفاده قانون‌مند از
          منابع سرویس است.
        </p>
        <h2>محتوای غیرمجاز</h2>
        <p>
          ارائه محتوای غیرقانونی، نقض حقوق دیگران، ارسال هرزنامه و تلاش برای
          نفوذ به سیستم‌ها مجاز نیست.
        </p>
        <h2>پشتیبانی و سفارش</h2>
        <p>
          وضعیت سفارش و سرویس در پنل کاربری ثبت می‌شود. سوالات فنی از طریق تیکت
          پشتیبانی پیگیری می‌شود.
        </p>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <div className="container page-narrow">
      <Seo
        title="سیاست حفظ حریم خصوصی"
        description="چگونگی نگهداری و استفاده از اطلاعات کاربران ElemenHost."
        path="/privacy"
      />
      <h1>سیاست حفظ حریم خصوصی</h1>
      <div className="card content-card">
        <h2>اطلاعات ما</h2>
        <p>
          نام، ایمیل، اطلاعات حساب و سوابق سفارش و تیکت فقط برای ارائه سرویس و
          پشتیبانی نگهداری می‌شوند.
        </p>
        <h2>امنیت</h2>
        <p>
          رمز عبور به‌صورت هش‌شده ذخیره می‌شود. توکن‌های احراز هویت با انقضا و
          امکان ابطال مدیریت می‌شوند.
        </p>
        <h2>حقوق کاربر</h2>
        <p>
          کاربر می‌تواند اطلاعات پروفایل و تنظیمات اعلان خود را از پنل کاربری
          به‌روزرسانی کند.
        </p>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <div className="container page-narrow center-page">
      <Seo title="صفحه پیدا نشد" description="صفحه درخواست‌شده وجود ندارد." />
      <p className="error-code">۴۰۴</p>
      <h1>صفحه درخواست‌شده پیدا نشد</h1>
      <p>نشانی وارد شده معتبر نیست یا صفحه جابه‌جا شده است.</p>
      <Link className="button" to="/">
        بازگشت به خانه
      </Link>
    </div>
  );
}

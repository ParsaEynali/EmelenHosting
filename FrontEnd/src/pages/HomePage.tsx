import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { Seo } from '../components/Seo';
import { api } from '../services/api';
import type { Product } from '../types';

const advantages = [
  {
    number: '01',
    title: 'میزبانی متناسب با تکنولوژی پروژه',
    description: 'برای Python، Node.js، وردپرس، فروشگاه اینترنتی یا سرور مجازی، سرویس متناسب با شیوه توسعه‌ات را انتخاب کن.',
  },
  {
    number: '02',
    title: 'پلن‌های روشن و قابل مقایسه',
    description: 'منابع، فضای ذخیره‌سازی، پهنای باند و قیمت هر پلن را کنار هم ببین و با اطلاعات مشخص تصمیم بگیر.',
  },
  {
    number: '03',
    title: 'مدیریت سفارش در یک پنل',
    description: 'سفارش‌ها، وضعیت پرداخت، سرویس‌ها و درخواست‌های پشتیبانی را از حساب کاربری خودت پیگیری کن.',
  },
];

const steps = [
  ['سرویس را انتخاب کن', 'نوع میزبانی و پلن متناسب با پروژه‌ات را انتخاب کن.'],
  ['سفارش را ثبت کن', 'با حساب کاربری وارد شو و جزئیات سفارش را بررسی کن.'],
  ['سفارش را پیگیری کن', 'وضعیت سفارش و پیام‌های پشتیبانی در پنل کاربری نمایش داده می‌شوند.'],
];

export default function HomePage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['products'],
    queryFn: async () => (await api.get<{ products: Product[] }>('/products')).data,
  });

  return (
    <>
      <Seo
        title="ElemenHost | هاست Python، Node.js، وردپرس و VPS"
        description="خرید هاست Python و Node.js، هاست وردپرس و ووکامرس و سرور مجازی VPS با پلن‌های شفاف و مدیریت سفارش آنلاین از ElemenHost."
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'ElemenHost',
          description: 'میزبانی وب، هاست تخصصی و سرور مجازی',
        }}
      />

      <section className="hero hero-modern">
        <div className="container hero-grid">
          <div className="hero-copy">
            <span className="eyebrow">زیرساخت پروژه‌های دیجیتال</span>
            <h1>پروژه‌ات را با زیرساختی درست شروع کن.</h1>
            <p className="lead">
              از اولین وب‌سایت تا اپلیکیشن و فروشگاه پرترافیک؛ هاست و سرور مناسب
              کارت را انتخاب کن، منابع را مقایسه کن و سفارش را از پنل خودت مدیریت کن.
            </p>
            <div className="hero-actions">
              <Link className="button" to="/products">مشاهده سرویس‌ها</Link>
              <Link className="button button-secondary" to="/plans/compare">مقایسه پلن‌ها</Link>
            </div>
            <div className="hero-trust">
              <span>هاست تخصصی</span>
              <span>سرور مجازی</span>
              <span>مدیریت سفارش آنلاین</span>
            </div>
          </div>
          <div className="hero-visual" aria-label="خدمات میزبانی ElemenHost">
            <div className="hero-visual-top">
              <span className="hero-live-dot" />
              <span>زیرساخت برای ایده‌های بزرگ</span>
            </div>
            <div className="hero-code-window" dir="ltr">
              <div><i /><i /><i /><span>elemenhost / deploy</span></div>
              <pre><code>{'project.start()\nserver.ready()\napp.goLive()'}</code></pre>
              <strong>Built for what’s next.</strong>
            </div>
            <div className="hero-mini-grid">
              <div><strong>Python</strong><span>Django · Flask · FastAPI</span></div>
              <div><strong>Node.js</strong><span>Express · NestJS</span></div>
              <div><strong>WordPress</strong><span>Website · Store</span></div>
              <div><strong>VPS</strong><span>Linux · Root access</span></div>
            </div>
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-heading section-heading-centered">
          <span className="eyebrow">خدمات ElemenHost</span>
          <h2>هر پروژه، زیرساخت مناسب خودش را می‌خواهد.</h2>
          <p className="lead">سرویس‌ها را بر اساس تکنولوژی و نوع استفاده انتخاب کن.</p>
        </div>
        {isLoading && <p className="empty-state">در حال بارگذاری سرویس‌ها...</p>}
        {error && <p className="form-error">دریافت سرویس‌ها با خطا مواجه شد. دوباره تلاش کن.</p>}
        <div className="grid grid-3">
          {data?.products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
        <div className="center-action">
          <Link className="button button-secondary" to="/products">مشاهده همه سرویس‌ها</Link>
        </div>
      </section>

      <section className="home-advantages">
        <div className="container section">
          <div className="section-heading">
            <span className="eyebrow">چرا ElemenHost؟</span>
            <h2>انتخاب ساده‌تر، مدیریت شفاف‌تر.</h2>
          </div>
          <div className="grid grid-3">
            {advantages.map((item) => (
              <article className="card home-advantage" key={item.number}>
                <span>{item.number}</span>
                <h3>{item.title}</h3>
                <p>{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <div className="section-heading">
          <span className="eyebrow">شروع کار</span>
          <h2>از انتخاب سرویس تا پیگیری سفارش</h2>
        </div>
        <div className="grid grid-3 home-steps">
          {steps.map(([title, description], index) => (
            <article className="card" key={title}>
              <span className="step-number">0{index + 1}</span>
              <h3>{title}</h3>
              <p>{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="home-cta">
        <div className="container home-cta-inner">
          <div>
            <span className="eyebrow">آماده‌ای شروع کنی؟</span>
            <h2>سرویس مناسب پروژه‌ات را پیدا کن.</h2>
            <p>پلن‌ها را مقایسه کن و با چند قدم ساده سفارش خودت را ثبت کن.</p>
          </div>
          <div className="hero-actions">
            <Link className="button" to="/products">انتخاب سرویس</Link>
            <Link className="button button-secondary" to="/contact">ارتباط با ما</Link>
          </div>
        </div>
      </section>
    </>
  );
}

import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { ProductCard } from '../components/ProductCard';
import { Seo } from '../components/Seo';
import { api } from '../services/api';
import type { Product } from '../types';

export default function HomePage() {
  const { data } = useQuery({
    queryKey: ['products'],
    queryFn: async () =>
      (await api.get<{ products: Product[] }>('/products')).data,
  });

  return (
    <>
      <Seo
        title="میزبانی وب حرفه‌ای"
        description="خدمات میزبانی Python، Node.js، WordPress، VPS و سرور شخصی با ElemenHost."
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: 'ElemenHost',
          description: 'ارائه‌دهنده خدمات میزبانی وب و سرور',
        }}
      />
      <section className="hero">
        <div className="container hero-grid">
          <div>
            <span className="eyebrow">زیرساخت قابل اعتماد</span>
            <h1>میزبانی وب حرفه‌ای برای رشد پروژه شما</h1>
            <p className="lead">
              از اجرای برنامه Python و Node.js تا فروشگاه WooCommerce و VPS؛
              منابع و پلن‌ها را شفاف مقایسه کنید.
            </p>
            <div className="hero-actions">
              <Link className="button" to="/products">
                مشاهده خدمات
              </Link>
              <Link className="button button-secondary" to="/plans/compare">
                مقایسه پلن‌ها
              </Link>
            </div>
          </div>
          <div className="hero-panel" aria-label="مزایای ElemenHost">
            <div>
              <strong>۷</strong>
              <span>سرویس تخصصی</span>
            </div>
            <div>
              <strong>۴</strong>
              <span>پلن برای هر سرویس</span>
            </div>
            <div>
              <strong>تیکت</strong>
              <span>مسیر پشتیبانی</span>
            </div>
          </div>
        </div>
      </section>
      <section className="container section">
        <div className="section-heading">
          <span className="eyebrow">محصولات</span>
          <h2>سرویس مناسب پروژه خود را انتخاب کنید</h2>
        </div>
        <div className="grid grid-3">
          {data?.products.slice(0, 6).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
        <div className="center-action">
          <Link className="button button-secondary" to="/products">
            همه محصولات
          </Link>
        </div>
      </section>
      <section className="container section">
        <div className="grid grid-3">
          <article className="card">
            <h3>امنیت در هسته سرویس</h3>
            <p>
              هش رمز عبور، اعتبارسنجی ورودی‌ها و کنترل دسترسی نقش‌محور در بک‌اند
              انجام می‌شود.
            </p>
          </article>
          <article className="card">
            <h3>طراحی فارسی و RTL</h3>
            <p>رابط کاربری پاسخ‌گو و راست‌به‌چپ برای موبایل، تبلت و دسکتاپ.</p>
          </article>
          <article className="card">
            <h3>اطلاعات قابل تنظیم</h3>
            <p>
              قیمت و منابع واقعی پس از تأیید شرکت در پنل مدیریت و صفحات عمومی
              به‌روزرسانی می‌شوند.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}

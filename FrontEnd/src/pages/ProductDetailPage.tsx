import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { PlanCard } from '../components/PlanCard';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';
import type { Product } from '../types';

export default function ProductDetailPage() {
  const { slug = '' } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () =>
      (await api.get<{ product: Product }>(`/products/${slug}`)).data,
    enabled: Boolean(slug),
  });
  const product = data?.product;

  if (isLoading)
    return (
      <div className="container section">
        <p>در حال دریافت اطلاعات سرویس...</p>
      </div>
    );
  if (error || !product)
    return (
      <div className="container section">
        <p className="form-error">
          {error ? getErrorMessage(error) : 'محصول پیدا نشد'}
        </p>
        <Link to="/products">بازگشت به محصولات</Link>
      </div>
    );

  return (
    <div className="container section">
      <Seo
        title={product.nameFa}
        description={product.descriptionFa}
        path={`/products/${product.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Product',
          name: product.nameFa,
          description: product.descriptionFa,
        }}
      />
      <nav className="breadcrumb" aria-label="مسیر صفحه">
        <Link to="/products">محصولات</Link>
        <span>/</span>
        <span>{product.nameFa}</span>
      </nav>
      <div className="section-heading">
        <span className="eyebrow">سرویس تخصصی</span>
        <h1>{product.nameFa}</h1>
        <p className="lead">{product.descriptionFa}</p>
      </div>
      <div className="card content-card">
        <h2>کاربرد و ویژگی‌های فنی</h2>
        <p>
          این سرویس برای اجرای پایدار {product.nameFa} طراحی شده و مشخصات آن بر
          اساس نوع پروژه قابل مقایسه است.
        </p>
        <ul className="feature-list">
          {product.features.map((feature) => (
            <li key={feature.label}>
              <span>{feature.label}</span>
              <strong>{feature.value}</strong>
            </li>
          ))}
        </ul>
      </div>
      <div className="section-heading">
        <h2>پلن‌های قابل خرید</h2>
        <p>
          چهار پلن را از نظر منابع و امکانات مقایسه کنید. مقادیر «تعیین می‌شود»
          تا تنظیم رسمی شرکت نمایش داده می‌شوند.
        </p>
      </div>
      <div className="grid grid-4 plans-grid">
        {product.plans.map((plan) => (
          <PlanCard key={plan.id} plan={plan} product={product} />
        ))}
      </div>
      <div className="card content-card">
        <h2>سؤالات متداول این سرویس</h2>
        <details className="accordion">
          <summary>آیا منابع پلن قابل ارتقا است؟</summary>
          <p>
            بله، پس از بررسی نیاز پروژه می‌توانید با پشتیبانی درباره ارتقا
            هماهنگ کنید.
          </p>
        </details>
        <details className="accordion">
          <summary>چطور سفارش ثبت می‌شود؟</summary>
          <p>
            پس از تنظیم رسمی قیمت، دکمه سفارش در کارت پلن فعال می‌شود و سفارش در
            پنل کاربری ثبت می‌گردد.
          </p>
        </details>
      </div>
    </div>
  );
}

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
    queryFn: async () => (await api.get<{ product: Product }>(`/products/${slug}`)).data,
    enabled: Boolean(slug),
  });
  const product = data?.product;

  if (isLoading) return <div className="container section"><p>در حال دریافت اطلاعات سرویس...</p></div>;
  if (error || !product) {
    return <div className="container section"><p className="form-error">{error ? getErrorMessage(error) : 'محصول پیدا نشد'}</p><Link to="/products">بازگشت به محصولات</Link></div>;
  }

  return (
    <div className="container section">
      <Seo title={product.nameFa} description={product.descriptionFa} path={`/products/${product.slug}`} jsonLd={{ '@context': 'https://schema.org', '@type': 'Product', name: product.nameFa, description: product.descriptionFa }} />
      <nav className="breadcrumb" aria-label="مسیر صفحه"><Link to="/products">محصولات</Link><span>/</span><span>{product.nameFa}</span></nav>
      <div className="section-heading">
        <span className="eyebrow">میزبانی تخصصی</span>
        <h1>{product.nameFa}</h1>
        <p className="lead">{product.descriptionFa}</p>
      </div>
      <div className="card content-card">
        <h2>امکانات سرویس</h2>
        <ul className="feature-list">
          {product.features.map((feature) => <li key={feature.label}><span>{feature.label}</span><strong>{feature.value}</strong></li>)}
        </ul>
      </div>
      <div className="section-heading">
        <h2>پلن‌ها و قیمت‌ها</h2>
        <p>منابع و امکانات هر پلن را بررسی کن و متناسب با نیاز پروژه‌ات سفارش بده.</p>
      </div>
      <div className="grid grid-4 plans-grid">
        {product.plans.map((plan) => <PlanCard key={plan.id} plan={plan} product={product} />)}
      </div>
      <div className="card content-card">
        <h2>سؤالات متداول</h2>
        <details className="accordion"><summary>آیا می‌توانم پلن خود را ارتقا بدهم؟</summary><p>بله؛ برای بررسی منابع موردنیاز و انتخاب پلن بالاتر، از پنل کاربری درخواست پشتیبانی ثبت کن.</p></details>
        <details className="accordion"><summary>بعد از ثبت سفارش چه اتفاقی می‌افتد؟</summary><p>سفارش و وضعیت پرداخت در پنل کاربری ثبت می‌شود. پس از پرداخت و بررسی سفارش، مراحل فعال‌سازی سرویس پیگیری خواهد شد.</p></details>
      </div>
    </div>
  );
}

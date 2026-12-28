import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { api } from '../services/api';
import type { Product } from '../types';
import { formatPrice, resourceValue } from '../utils/format';

export default function PlansComparePage() {
  const { data } = useQuery({
    queryKey: ['products'],
    queryFn: async () =>
      (await api.get<{ products: Product[] }>('/products')).data,
  });
  const [slug, setSlug] = useState('');
  useEffect(() => {
    if (!slug && data?.products[0]) {
      setSlug(data.products[0].slug);
    }
  }, [data?.products, slug]);
  const product = data?.products.find((item) => item.slug === slug);

  return (
    <div className="container section">
      <Seo
        title="مقایسه پلن‌ها"
        description="مقایسه منابع و مشخصات چهار پلن هر سرویس ElemenHost."
        path="/plans/compare"
      />
      <div className="section-heading">
        <span className="eyebrow">مقایسه فنی</span>
        <h1>مقایسه پلن‌ها</h1>
        <p>
          سرویس موردنظر را انتخاب کنید تا چهار پلن در کنار هم نمایش داده شوند.
        </p>
      </div>
      <label className="field">
        <span>سرویس</span>
        <select value={slug} onChange={(event) => setSlug(event.target.value)}>
          {data?.products.map((item) => (
            <option key={item.id} value={item.slug}>
              {item.nameFa}
            </option>
          ))}
        </select>
      </label>
      {product && (
        <div className="table-wrap">
          <table className="compare-table">
            <thead>
              <tr>
                <th>مشخصات</th>
                {product.plans.map((plan) => (
                  <th key={plan.id}>{plan.name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              <tr>
                <th>قیمت</th>
                {product.plans.map((plan) => (
                  <td key={plan.id}>
                    {plan.isConfigured
                      ? formatPrice(plan.price, plan.currency)
                      : 'اعلام می‌شود'}
                  </td>
                ))}
              </tr>
              <tr>
                <th>فضای ذخیره‌سازی</th>
                {product.plans.map((plan) => (
                  <td key={plan.id}>
                    {plan.storageMb
                      ? `${resourceValue(plan.storageMb)} مگابایت`
                      : 'تعیین می‌شود'}
                  </td>
                ))}
              </tr>
              <tr>
                <th>RAM</th>
                {product.plans.map((plan) => (
                  <td key={plan.id}>
                    {plan.ramMb
                      ? `${resourceValue(plan.ramMb)} مگابایت`
                      : 'تعیین می‌شود'}
                  </td>
                ))}
              </tr>
              <tr>
                <th>CPU</th>
                {product.plans.map((plan) => (
                  <td key={plan.id}>
                    {plan.cpuCores
                      ? `${resourceValue(plan.cpuCores)} هسته`
                      : 'تعیین می‌شود'}
                  </td>
                ))}
              </tr>
              <tr>
                <th>پهنای باند</th>
                {product.plans.map((plan) => (
                  <td key={plan.id}>
                    {plan.bandwidthGb
                      ? `${resourceValue(plan.bandwidthGb)} گیگابایت`
                      : 'تعیین می‌شود'}
                  </td>
                ))}
              </tr>
              <tr>
                <th>وب‌سایت یا دامنه</th>
                {product.plans.map((plan) => (
                  <td key={plan.id}>
                    {plan.websites
                      ? resourceValue(plan.websites)
                      : 'تعیین می‌شود'}
                  </td>
                ))}
              </tr>
              {product.features[0] && (
                <tr>
                  <th>{product.features[0].label}</th>
                  {product.plans.map((plan) => (
                    <td key={plan.id}>{product.features[0].value}</td>
                  ))}
                </tr>
              )}
              <tr>
                <th>پشتیبانی</th>
                {product.plans.map((plan) => (
                  <td key={plan.id}>{plan.supportStatus}</td>
                ))}
              </tr>
              <tr>
                <th>عملیات</th>
                {product.plans.map((plan) => (
                  <td key={plan.id}>
                    <Link to={`/products/${product.slug}`}>مشاهده و سفارش</Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

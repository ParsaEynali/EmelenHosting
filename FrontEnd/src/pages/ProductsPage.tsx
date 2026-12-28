import { useQuery } from '@tanstack/react-query';
import { ProductCard } from '../components/ProductCard';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';
import type { Product } from '../types';

export default function ProductsPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['products'],
    queryFn: async () =>
      (await api.get<{ products: Product[] }>('/products')).data,
  });

  return (
    <div className="container section">
      <Seo
        title="محصولات"
        description="بررسی خدمات میزبانی و سرورهای ElemenHost."
        path="/products"
      />
      <div className="section-heading">
        <span className="eyebrow">کاتالوگ خدمات</span>
        <h1>محصولات ElemenHost</h1>
        <p>برای هر سرویس چهار پلن قابل مقایسه در نظر گرفته شده است.</p>
      </div>
      {isLoading && <p>در حال دریافت محصولات...</p>}
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="grid grid-3">
        {data?.products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </div>
  );
}

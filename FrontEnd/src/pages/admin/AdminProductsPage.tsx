import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Product } from '../../types';

interface AdminProduct extends Product {
  isActive: boolean;
  planCount: number | string;
}

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    slug: '',
    nameFa: '',
    descriptionFa: '',
  });
  const { data, error } = useQuery({
    queryKey: ['admin-products'],
    queryFn: async () =>
      (await api.get<{ products: AdminProduct[] }>('/admin/products')).data,
  });
  const create = useMutation({
    mutationFn: async () => api.post('/admin/products', values),
    onSuccess: () => {
      setValues({ slug: '', nameFa: '', descriptionFa: '' });
      void queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });
  const toggle = useMutation({
    mutationFn: async (product: AdminProduct) =>
      api.patch(`/admin/products/${product.id}`, {
        isActive: !product.isActive,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-products'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    void create.mutateAsync().catch(() => undefined);
  }

  return (
    <div>
      <Seo
        title="مدیریت محصولات"
        description="مدیریت محصولات ElemenHost."
        path="/admin/products"
      />
      <div className="page-heading">
        <div>
          <h1>مدیریت محصولات</h1>
          <p>محصول جدید بسازید یا نمایش عمومی آن‌ها را کنترل کنید.</p>
        </div>
      </div>
      <form className="card form-card" onSubmit={submit}>
        <h2>محصول جدید</h2>
        {create.isError && (
          <p className="form-error">{getErrorMessage(create.error)}</p>
        )}
        <label className="field">
          <span>نشانی انگلیسی (slug)</span>
          <input
            value={values.slug}
            onChange={(event) =>
              setValues({ ...values, slug: event.target.value })
            }
            placeholder="example-host"
          />
        </label>
        <label className="field">
          <span>نام فارسی</span>
          <input
            value={values.nameFa}
            onChange={(event) =>
              setValues({ ...values, nameFa: event.target.value })
            }
          />
        </label>
        <label className="field">
          <span>توضیح</span>
          <textarea
            rows={4}
            value={values.descriptionFa}
            onChange={(event) =>
              setValues({ ...values, descriptionFa: event.target.value })
            }
          />
        </label>
        <button className="button" type="submit" disabled={create.isPending}>
          ایجاد محصول
        </button>
      </form>
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>نام</th>
              <th>نشانی</th>
              <th>پلن‌ها</th>
              <th>وضعیت</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {data?.products.map((product) => (
              <tr key={product.id}>
                <td>{product.nameFa}</td>
                <td dir="ltr">{product.slug}</td>
                <td>{product.planCount}</td>
                <td>{product.isActive ? 'نمایش عمومی' : 'مخفی'}</td>
                <td>
                  <button
                    className="button button-small button-secondary"
                    type="button"
                    onClick={() =>
                      void toggle.mutateAsync(product).catch(() => undefined)
                    }
                  >
                    {product.isActive ? 'مخفی کردن' : 'نمایش عمومی'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

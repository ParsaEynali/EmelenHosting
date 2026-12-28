import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Plan, Product } from '../../types';

function PlanEditor({ plan }: { plan: Plan }) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    price: Number(plan.price),
    storageMb: plan.storageMb,
    ramMb: plan.ramMb,
    cpuCores: Number(plan.cpuCores),
    bandwidthGb: Number(plan.bandwidthGb),
    websites: plan.websites,
    isConfigured: plan.isConfigured,
    isActive: plan.isActive,
  });
  useEffect(
    () =>
      setValues({
        price: Number(plan.price),
        storageMb: plan.storageMb,
        ramMb: plan.ramMb,
        cpuCores: Number(plan.cpuCores),
        bandwidthGb: Number(plan.bandwidthGb),
        websites: plan.websites,
        isConfigured: plan.isConfigured,
        isActive: plan.isActive,
      }),
    [plan],
  );
  const mutation = useMutation({
    mutationFn: async () => api.patch(`/admin/plans/${plan.id}`, values),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({
        queryKey: ['product', plan.productSlug],
      });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    void mutation.mutateAsync().catch(() => undefined);
  }

  return (
    <form className="card form-card plan-editor" onSubmit={submit}>
      <div className="plan-heading">
        <h3>
          {plan.productName} — {plan.name}
        </h3>
        <span
          className={
            plan.isConfigured ? 'status status-active' : 'status status-pending'
          }
        >
          {plan.isConfigured ? 'تنظیم شده' : 'تنظیم نشده'}
        </span>
      </div>
      {mutation.isError && (
        <p className="form-error">{getErrorMessage(mutation.error)}</p>
      )}
      {mutation.isSuccess && <p className="form-success">پلن ذخیره شد.</p>}
      <div className="form-grid">
        <label className="field">
          <span>قیمت</span>
          <input
            type="number"
            min="0"
            value={values.price}
            onChange={(event) =>
              setValues({ ...values, price: Number(event.target.value) })
            }
          />
        </label>
        <label className="field">
          <span>ذخیره‌سازی (MB)</span>
          <input
            type="number"
            min="0"
            value={values.storageMb}
            onChange={(event) =>
              setValues({ ...values, storageMb: Number(event.target.value) })
            }
          />
        </label>
        <label className="field">
          <span>RAM (MB)</span>
          <input
            type="number"
            min="0"
            value={values.ramMb}
            onChange={(event) =>
              setValues({ ...values, ramMb: Number(event.target.value) })
            }
          />
        </label>
        <label className="field">
          <span>CPU</span>
          <input
            type="number"
            min="0"
            step="0.5"
            value={values.cpuCores}
            onChange={(event) =>
              setValues({ ...values, cpuCores: Number(event.target.value) })
            }
          />
        </label>
        <label className="field">
          <span>پهنای باند (GB)</span>
          <input
            type="number"
            min="0"
            value={values.bandwidthGb}
            onChange={(event) =>
              setValues({ ...values, bandwidthGb: Number(event.target.value) })
            }
          />
        </label>
        <label className="field">
          <span>وب‌سایت</span>
          <input
            type="number"
            min="0"
            value={values.websites}
            onChange={(event) =>
              setValues({ ...values, websites: Number(event.target.value) })
            }
          />
        </label>
      </div>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={values.isConfigured}
          onChange={(event) =>
            setValues({ ...values, isConfigured: event.target.checked })
          }
        />
        <span>قیمت و منابع توسط شرکت تأیید شده‌اند</span>
      </label>
      <label className="checkbox-field">
        <input
          type="checkbox"
          checked={values.isActive}
          onChange={(event) =>
            setValues({ ...values, isActive: event.target.checked })
          }
        />
        <span>پلن فعال است</span>
      </label>
      <button className="button" type="submit" disabled={mutation.isPending}>
        ذخیره پلن
      </button>
    </form>
  );
}

export default function AdminPlansPage() {
  const { data: plansData, error } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: async () =>
      (await api.get<{ plans: Plan[] }>('/admin/plans')).data,
  });
  const { data: productsData } = useQuery({
    queryKey: ['products'],
    queryFn: async () =>
      (await api.get<{ products: Product[] }>('/products')).data,
  });
  const [productSlug, setProductSlug] = useState('');
  const plans =
    plansData?.plans.filter(
      (plan) => !productSlug || plan.productSlug === productSlug,
    ) ?? [];
  return (
    <div>
      <Seo
        title="مدیریت پلن‌ها"
        description="تنظیم قیمت و منابع پلن‌های ElemenHost."
        path="/admin/plans"
      />
      <div className="page-heading">
        <div>
          <h1>مدیریت پلن‌ها</h1>
          <p>قیمت و منابع واقعی را فقط پس از تأیید شرکت وارد کنید.</p>
        </div>
        <label className="field inline-field">
          <span>فیلتر سرویس</span>
          <select
            value={productSlug}
            onChange={(event) => setProductSlug(event.target.value)}
          >
            <option value="">همه سرویس‌ها</option>
            {productsData?.products.map((product) => (
              <option key={product.id} value={product.slug}>
                {product.nameFa}
              </option>
            ))}
          </select>
        </label>
      </div>
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="grid grid-2">
        {plans.map((plan) => (
          <PlanEditor key={plan.id} plan={plan} />
        ))}
      </div>
    </div>
  );
}

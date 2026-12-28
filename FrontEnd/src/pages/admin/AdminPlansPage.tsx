import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Plan, Product } from '../../types';

interface PlanFormValues {
  name: string;
  price: number;
  billingPeriod: 'monthly' | 'yearly';
  storageMb: number;
  ramMb: number;
  cpuCores: number;
  bandwidthGb: number;
  websites: number;
  supportStatus: string;
  featuresJson: string;
  isConfigured: boolean;
  isActive: boolean;
}

function getPlanValues(plan: Plan): PlanFormValues {
  return {
    name: plan.name,
    price: Number(plan.price),
    billingPeriod: plan.billingPeriod,
    storageMb: plan.storageMb,
    ramMb: plan.ramMb,
    cpuCores: Number(plan.cpuCores),
    bandwidthGb: Number(plan.bandwidthGb),
    websites: plan.websites,
    supportStatus: plan.supportStatus,
    featuresJson: JSON.stringify(plan.features ?? {}, null, 2),
    isConfigured: plan.isConfigured,
    isActive: plan.isActive,
  };
}

function PlanEditor({ plan }: { plan: Plan }) {
  const queryClient = useQueryClient();
  const [values, setValues] = useState<PlanFormValues>(() => getPlanValues(plan));
  const [featuresError, setFeaturesError] = useState('');
  useEffect(() => setValues(getPlanValues(plan)), [plan]);

  const mutation = useMutation({
    mutationFn: async () => {
      let features: Record<string, unknown>;
      try {
        const parsed: unknown = JSON.parse(values.featuresJson || '{}');
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          throw new Error('ویژگی‌ها باید یک JSON object باشند.');
        }
        features = parsed as Record<string, unknown>;
        setFeaturesError('');
      } catch {
        setFeaturesError('JSON ویژگی‌ها معتبر نیست؛ یک شیء JSON وارد کنید.');
        throw new Error('JSON ویژگی‌ها معتبر نیست.');
      }
      const { featuresJson: _featuresJson, ...fields } = values;
      return api.patch(`/admin/plans/${plan.id}`, { ...fields, features });
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-plans'] });
      void queryClient.invalidateQueries({ queryKey: ['products'] });
      void queryClient.invalidateQueries({ queryKey: ['product', plan.productSlug] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    void mutation.mutateAsync().catch(() => undefined);
  }

  function updateNumber(field: 'price' | 'storageMb' | 'ramMb' | 'cpuCores' | 'bandwidthGb' | 'websites', value: string) {
    setValues((current) => ({ ...current, [field]: Number(value) }));
  }

  return (
    <form className="card form-card plan-editor" onSubmit={submit}>
      <div className="plan-heading">
        <h3>{plan.productName} — {plan.name}</h3>
        <span className={plan.isConfigured ? 'status status-active' : 'status status-pending'}>
          {plan.isConfigured ? 'تنظیم شده' : 'تنظیم نشده'}
        </span>
      </div>
      {mutation.isError && <p className="form-error">{featuresError || getErrorMessage(mutation.error)}</p>}
      {mutation.isSuccess && <p className="form-success">پلن ذخیره شد.</p>}
      <div className="form-grid">
        <label className="field">
          <span>نام پلن</span>
          <input required maxLength={100} value={values.name} onChange={(event) => setValues({ ...values, name: event.target.value })} />
        </label>
        <label className="field">
          <span>قیمت</span>
          <input type="number" min="0" step="any" value={values.price} onChange={(event) => updateNumber('price', event.target.value)} />
        </label>
        <label className="field">
          <span>دوره پرداخت</span>
          <select value={values.billingPeriod} onChange={(event) => setValues({ ...values, billingPeriod: event.target.value as PlanFormValues['billingPeriod'] })}>
            <option value="monthly">ماهانه</option>
            <option value="yearly">سالانه</option>
          </select>
        </label>
        <label className="field">
          <span>ذخیره‌سازی (MB)</span>
          <input type="number" min="0" value={values.storageMb} onChange={(event) => updateNumber('storageMb', event.target.value)} />
        </label>
        <label className="field">
          <span>RAM (MB)</span>
          <input type="number" min="0" value={values.ramMb} onChange={(event) => updateNumber('ramMb', event.target.value)} />
        </label>
        <label className="field">
          <span>CPU</span>
          <input type="number" min="0" step="0.5" value={values.cpuCores} onChange={(event) => updateNumber('cpuCores', event.target.value)} />
        </label>
        <label className="field">
          <span>پهنای باند (GB)</span>
          <input type="number" min="0" value={values.bandwidthGb} onChange={(event) => updateNumber('bandwidthGb', event.target.value)} />
        </label>
        <label className="field">
          <span>تعداد وب‌سایت</span>
          <input type="number" min="0" value={values.websites} onChange={(event) => updateNumber('websites', event.target.value)} />
        </label>
        <label className="field">
          <span>وضعیت پشتیبانی</span>
          <input maxLength={160} value={values.supportStatus} onChange={(event) => setValues({ ...values, supportStatus: event.target.value })} />
        </label>
      </div>
      <label className="field">
        <span>ویژگی‌های تکمیلی (JSON)</span>
        <textarea rows={5} value={values.featuresJson} onChange={(event) => { setValues({ ...values, featuresJson: event.target.value }); setFeaturesError(''); }} />
      </label>
      <label className="checkbox-field">
        <input type="checkbox" checked={values.isConfigured} onChange={(event) => setValues({ ...values, isConfigured: event.target.checked })} />
        <span>قیمت و منابع توسط شرکت تأیید شده‌اند</span>
      </label>
      <label className="checkbox-field">
        <input type="checkbox" checked={values.isActive} onChange={(event) => setValues({ ...values, isActive: event.target.checked })} />
        <span>پلن فعال است</span>
      </label>
      <button className="button" type="submit" disabled={mutation.isPending}>
        {mutation.isPending ? 'در حال ذخیره…' : 'ذخیره پلن'}
      </button>
    </form>
  );
}

export default function AdminPlansPage() {
  const { data: plansData, error } = useQuery({
    queryKey: ['admin-plans'],
    queryFn: async () => (await api.get<{ plans: Plan[] }>('/admin/plans')).data,
  });
  const { data: productsData } = useQuery({
    queryKey: ['products'],
    queryFn: async () => (await api.get<{ products: Product[] }>('/products')).data,
  });
  const [productSlug, setProductSlug] = useState('');
  const plans = plansData?.plans.filter((plan) => !productSlug || plan.productSlug === productSlug) ?? [];
  return (
    <div>
      <Seo title="مدیریت پلن‌ها" description="تنظیم قیمت و منابع پلن‌های ElemenHost." path="/admin/plans" />
      <div className="page-heading">
        <div>
          <h1>مدیریت پلن‌ها</h1>
          <p>قیمت، دوره پرداخت، منابع و ویژگی‌های واقعی را ویرایش کنید. فقط پس از تأیید شرکت، پلن را تأییدشده و فعال کنید.</p>
        </div>
        <label className="field inline-field">
          <span>فیلتر سرویس</span>
          <select value={productSlug} onChange={(event) => setProductSlug(event.target.value)}>
            <option value="">همه سرویس‌ها</option>
            {productsData?.products.map((product) => <option key={product.id} value={product.slug}>{product.nameFa}</option>)}
          </select>
        </label>
      </div>
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="grid grid-2">
        {plans.map((plan) => <PlanEditor key={plan.id} plan={plan} />)}
      </div>
    </div>
  );
}

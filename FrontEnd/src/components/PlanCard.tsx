import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { api, getErrorMessage } from '../services/api';
import type { Order, Plan, Product } from '../types';
import { formatPrice, resourceValue } from '../utils/format';

interface PlanCardProps {
  plan: Plan;
  product: Product;
}

export function PlanCard({ plan, product }: PlanCardProps) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const order = useMutation({
    mutationFn: async () =>
      (await api.post<{ order: Order }>('/account/orders', { planId: plan.id }))
        .data,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      navigate('/account/orders');
    },
  });

  const specs = [
    {
      label: 'فضای ذخیره‌سازی',
      value: plan.storageMb
        ? `${resourceValue(plan.storageMb)} مگابایت`
        : 'تعیین می‌شود',
    },
    {
      label: 'RAM',
      value: plan.ramMb
        ? `${resourceValue(plan.ramMb)} مگابایت`
        : 'تعیین می‌شود',
    },
    {
      label: 'CPU',
      value: plan.cpuCores
        ? `${resourceValue(plan.cpuCores)} هسته`
        : 'تعیین می‌شود',
    },
    {
      label: 'پهنای باند',
      value: plan.bandwidthGb
        ? `${resourceValue(plan.bandwidthGb)} گیگابایت`
        : 'تعیین می‌شود',
    },
    {
      label: 'وب‌سایت یا دامنه',
      value: plan.websites ? resourceValue(plan.websites) : 'تعیین می‌شود',
    },
  ];

  return (
    <article className="card plan-card">
      <div className="plan-heading">
        <h3>{plan.name}</h3>
        {!plan.isConfigured && (
          <span className="status status-pending">در حال تنظیم</span>
        )}
      </div>
      <p className="plan-price">
        {plan.isConfigured
          ? formatPrice(plan.price, plan.currency)
          : 'قیمت واقعی اعلام می‌شود'}
      </p>
      <small>
        {plan.billingPeriod === 'yearly' ? 'پرداخت سالانه' : 'پرداخت ماهانه'}
      </small>
      <ul className="spec-list">
        {specs.map((spec) => (
          <li key={spec.label}>
            <span>{spec.label}</span>
            <strong>{spec.value}</strong>
          </li>
        ))}
        {product.features.map((feature) => (
          <li key={feature.label}>
            <span>{feature.label}</span>
            <strong>{feature.value}</strong>
          </li>
        ))}
      </ul>
      <p className="muted">{plan.supportStatus}</p>
      {order.isError && (
        <p className="form-error">{getErrorMessage(order.error)}</p>
      )}
      {plan.isConfigured ? (
        user ? (
          <button
            className="button"
            type="button"
            disabled={order.isPending}
            onClick={() => void order.mutate()}
          >
            {order.isPending ? 'در حال ثبت...' : 'سفارش این پلن'}
          </button>
        ) : (
          <Link
            className="button"
            to="/login"
            state={{ from: location.pathname }}
          >
            ورود و سفارش
          </Link>
        )
      ) : (
        <Link
          className="button button-secondary"
          to={`/contact?product=${product.slug}`}
        >
          درخواست مشاوره
        </Link>
      )}
    </article>
  );
}

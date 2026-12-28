import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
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
  const queryClient = useQueryClient();
  const paymentTab = useRef<Window | null>(null);
  const [popupError, setPopupError] = useState('');

  useEffect(() => {
    const handlePaymentMessage = (event: MessageEvent) => {
      if (event.origin !== window.location.origin || event.data?.type !== 'elemenhost:service-created') return;
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['services'] });
    };
    window.addEventListener('message', handlePaymentMessage);
    return () => window.removeEventListener('message', handlePaymentMessage);
  }, [queryClient]);

  const order = useMutation({
    mutationFn: async () =>
      (await api.post<{ order: Order }>('/account/orders', { planId: plan.id })).data,
    onSuccess: ({ order: createdOrder }) => {
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      const url = `${window.location.origin}/payment/${createdOrder.id}`;
      if (paymentTab.current && !paymentTab.current.closed) {
        paymentTab.current.location.replace(url);
      } else {
        window.location.assign(url);
      }
    },
    onError: () => {
      paymentTab.current?.close();
      paymentTab.current = null;
    },
  });

  const startCheckout = () => {
    setPopupError('');
    const tab = window.open('about:blank', '_blank');
    if (!tab) {
      setPopupError('مرورگر اجازه باز کردن تب جدید را نداد. Pop-up را برای این سایت فعال کن و دوباره تلاش کن.');
      return;
    }
    paymentTab.current = tab;
    tab.document.title = 'ElemenHost | Secure Checkout';
    tab.document.body.innerHTML = '<main style="font:16px Arial;max-width:520px;margin:15vh auto;padding:24px;color:#172033"><h2>ElemenHost</h2><p>در حال ثبت سفارش و انتقال به درگاه پرداخت...</p></main>';
    order.mutate();
  };

  const specs = [
    { label: 'فضای ذخیره‌سازی', value: `${resourceValue(plan.storageMb)} مگابایت` },
    { label: 'RAM', value: `${resourceValue(plan.ramMb)} مگابایت` },
    { label: 'CPU', value: `${resourceValue(plan.cpuCores)} هسته` },
    { label: 'پهنای باند', value: `${resourceValue(plan.bandwidthGb)} گیگابایت` },
    { label: 'وب‌سایت یا دامنه', value: resourceValue(plan.websites) },
  ];

  return (
    <article className="card plan-card">
      <div className="plan-heading"><h3>{plan.name}</h3></div>
      <p className="plan-price">{formatPrice(plan.price, plan.currency)}</p>
      <small>{plan.billingPeriod === 'yearly' ? 'پرداخت سالانه' : 'پرداخت ماهانه'}</small>
      <ul className="spec-list">
        {specs.map((spec) => <li key={spec.label}><span>{spec.label}</span><strong>{spec.value}</strong></li>)}
        {product.features.map((feature) => <li key={feature.label}><span>{feature.label}</span><strong>{feature.value}</strong></li>)}
      </ul>
      <p className="muted">{plan.supportStatus}</p>
      {order.isError && <p className="form-error">{getErrorMessage(order.error)}</p>}
      {popupError && <p className="form-error">{popupError}</p>}
      {user ? (
        <button className="button" type="button" disabled={order.isPending} onClick={startCheckout}>
          {order.isPending ? 'در حال ثبت سفارش...' : 'سفارش و پرداخت در تب جدید'}
        </button>
      ) : (
        <Link className="button" to="/login" state={{ from: location.pathname }}>ورود و سفارش</Link>
      )}
    </article>
  );
}

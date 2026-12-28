import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';
import type { Order } from '../types';
import { formatPrice } from '../utils/format';

interface SimulatedPayment {
  id: string;
  orderId: string;
  amount: number | string;
  currency: string;
  status: 'INITIATED' | 'SUCCEEDED' | 'FAILED';
  gatewayReference: string;
  expiresAt: string;
}

interface PaymentResult {
  paymentId: string;
  status: 'SUCCEEDED' | 'FAILED';
  reference: string;
  expired?: boolean;
  alreadyCompleted?: boolean;
}

export default function PaymentPage() {
  const { orderId = '' } = useParams();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<PaymentResult | null>(null);
  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => (await api.get<{ order: Order }>(`/account/orders/${orderId}`)).data.order,
    enabled: Boolean(orderId),
  });

  const start = useMutation({
    mutationFn: async () => (await api.post<{ payment: SimulatedPayment }>(
      `/account/payments/orders/${orderId}/simulated`,
    )).data.payment,
  });

  const finish = useMutation({
    mutationFn: async (outcome: 'SUCCESS' | 'FAILED') => {
      if (!start.data) throw new Error('ابتدا تراکنش آزمایشی را آغاز کنید');
      return (await api.post<{ result: PaymentResult }>(
        `/account/payments/${start.data.id}/complete`,
        { outcome },
      )).data.result;
    },
    onSuccess: async (paymentResult) => {
      setResult(paymentResult);
      await queryClient.invalidateQueries({ queryKey: ['orders'] });
      await queryClient.invalidateQueries({ queryKey: ['order', orderId] });
    },
  });

  const order = orderQuery.data;
  const payment = start.data;

  return (
    <main className="container page-narrow section payment-page">
      <Seo title="درگاه پرداخت آزمایشی" description="محیط شبیه‌سازی پرداخت ElemenHost؛ بدون انتقال وجه واقعی." path={`/payment/${orderId}`} />
      <div className="payment-security-note">
        <strong>محیط تست پرداخت</strong>
        <span>این درگاه کاملاً شبیه‌سازی‌شده است و هیچ پول واقعی جابه‌جا نمی‌شود.</span>
      </div>
      {orderQuery.isLoading && <p>در حال دریافت سفارش...</p>}
      {orderQuery.isError && <p className="form-error">{getErrorMessage(orderQuery.error)}</p>}
      {order && (
        <section className="card payment-order">
          <span className="eyebrow">خلاصه سفارش</span>
          <h1>{order.productName}</h1>
          <p>{order.planName}</p>
          <div className="payment-total"><span>مبلغ قابل پرداخت</span><strong>{formatPrice(order.total, order.currency)}</strong></div>
        </section>
      )}

      {!result?.status && order?.status === 'PENDING' && (
        <section className="bank-card">
          <div className="bank-card-header">
            <div className="bank-brand-mark">S</div>
            <div><strong>شبکه پرداخت شتاب</strong><small>درگاه بانکی آزمایشی ElemenHost</small></div>
            <span className="bank-test-pill">SANDBOX</span>
          </div>
          {!payment ? (
            <div className="bank-intro">
              <h2>اتصال به درگاه پرداخت</h2>
              <p>برای ساخت تراکنش آزمایشی روی دکمه زیر بزن. اطلاعات کارت واقعی از شما دریافت نمی‌شود.</p>
              <button className="button bank-submit" type="button" disabled={start.isPending} onClick={() => start.mutate()}>
                {start.isPending ? 'در حال اتصال...' : 'ورود به درگاه آزمایشی'}
              </button>
              {start.isError && <p className="form-error">{getErrorMessage(start.error)}</p>}
            </div>
          ) : (
            <div className="bank-form">
              <div className="bank-amount"><span>مبلغ تراکنش</span><strong>{formatPrice(payment.amount, payment.currency)}</strong></div>
              <label className="field"><span>شماره کارت نمایشی</span><input dir="ltr" readOnly value="6037 - XXXX - XXXX - 0000" /></label>
              <div className="form-grid">
                <label className="field"><span>تاریخ انقضا</span><input dir="ltr" readOnly value="MM / YY" /></label>
                <label className="field"><span>رمز پویا</span><input dir="ltr" readOnly value="••••••" /></label>
              </div>
              <p className="muted">شماره کارت، CVV2 و رمز واقعی وارد نکنید؛ این صفحه هیچ اطلاعات بانکی دریافت یا ذخیره نمی‌کند.</p>
              <div className="bank-reference">شماره پیگیری: <b dir="ltr">{payment.gatewayReference}</b></div>
              <div className="bank-actions">
                <button className="button" type="button" disabled={finish.isPending} onClick={() => finish.mutate('SUCCESS')}>شبیه‌سازی پرداخت موفق</button>
                <button className="button button-secondary" type="button" disabled={finish.isPending} onClick={() => finish.mutate('FAILED')}>شبیه‌سازی پرداخت ناموفق</button>
              </div>
              {finish.isError && <p className="form-error">{getErrorMessage(finish.error)}</p>}
            </div>
          )}
        </section>
      )}

      {result && (
        <section className={`card payment-result ${result.status === 'SUCCEEDED' ? 'payment-result-success' : 'payment-result-failed'}`}>
          <div className="payment-result-icon">{result.status === 'SUCCEEDED' ? '✓' : '×'}</div>
          <h2>{result.status === 'SUCCEEDED' ? 'پرداخت آزمایشی موفق بود' : 'پرداخت آزمایشی ناموفق بود'}</h2>
          <p>{result.expired ? 'مهلت این تراکنش به پایان رسیده است.' : result.status === 'SUCCEEDED' ? 'وضعیت سفارش به پرداخت‌شده تغییر کرد.' : 'هیچ مبلغی از حسابی کسر نشده است. می‌توانی دوباره تلاش کنی.'}</p>
          <p className="bank-reference">شماره پیگیری: <b dir="ltr">{result.reference}</b></p>
          <Link className="button" to="/account/orders">مشاهده سفارش‌ها</Link>
          {result.status === 'FAILED' && <button className="button button-secondary" type="button" onClick={() => { setResult(null); start.reset(); finish.reset(); }}>تلاش دوباره</button>}
        </section>
      )}
      {order && order.status !== 'PENDING' && !result && (
        <section className="card payment-result payment-result-success">
          <h2>این سفارش در وضعیت قابل پرداخت نیست.</h2>
          <p>وضعیت فعلی: {order.status}</p>
          <Link className="button" to="/account/orders">بازگشت به سفارش‌ها</Link>
        </section>
      )}
      <p className="payment-back"><Link to="/account/orders">بازگشت به سفارش‌ها</Link></p>
    </main>
  );
}

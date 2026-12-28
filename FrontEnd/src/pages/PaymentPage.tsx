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
  serviceId?: string;
}

export default function PaymentPage() {
  const { orderId = '' } = useParams();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [cardNumber, setCardNumber] = useState('0000 0000 0000 0000');
  const [cvv2, setCvv2] = useState('000');
  const [expiry, setExpiry] = useState('12/30');
  const [otp, setOtp] = useState('123456');
  const testCardValid =
    cardNumber.replace(/\s/g, '') === '0000000000000000' &&
    cvv2 === '000' && expiry === '12/30' && otp === '123456';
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
      await queryClient.invalidateQueries({ queryKey: ['services'] });
      if (paymentResult.status === 'SUCCEEDED') {
        window.opener?.postMessage(
          { type: 'elemenhost:service-created', serviceId: paymentResult.serviceId },
          window.location.origin,
        );
      }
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
              <label className="field"><span>شماره کارت آزمایشی</span><input dir="ltr" inputMode="numeric" autoComplete="off" maxLength={19} value={cardNumber} onChange={(event) => setCardNumber(event.target.value)} /></label>
              <div className="form-grid">
                <label className="field"><span>CVV2 آزمایشی</span><input dir="ltr" inputMode="numeric" autoComplete="off" maxLength={3} value={cvv2} onChange={(event) => setCvv2(event.target.value)} /></label>
                <label className="field"><span>تاریخ انقضا</span><input dir="ltr" autoComplete="off" maxLength={5} value={expiry} onChange={(event) => setExpiry(event.target.value)} /></label>
              </div>
              <label className="field"><span>رمز پویای آزمایشی</span><input dir="ltr" inputMode="numeric" autoComplete="off" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value)} /></label>
              <p className="payment-test-credentials">اطلاعات تست: کارت <b dir="ltr">0000 0000 0000 0000</b>، CVV2 <b>000</b>، انقضا <b dir="ltr">12/30</b> و رمز <b>123456</b>.</p>
              <p className="muted">این اطلاعات ساختگی‌اند و فقط در همین مرورگر بررسی می‌شوند؛ هیچ شماره کارت یا رمز بانکی به سرور ارسال یا ذخیره نمی‌شود.</p>
              <div className="bank-reference">شماره پیگیری: <b dir="ltr">{payment.gatewayReference}</b></div>
              <div className="bank-actions">
                <button className="button" type="button" disabled={finish.isPending || !testCardValid} onClick={() => finish.mutate('SUCCESS')}>پرداخت آزمایشی</button>
                <button className="button button-secondary" type="button" disabled={finish.isPending || !testCardValid} onClick={() => finish.mutate('FAILED')}>شبیه‌سازی خطای بانکی</button>
              </div>
              {!testCardValid && <p className="form-error">برای ادامه، اطلاعات کارت تست را دقیقاً مطابق نمونه وارد کن.</p>}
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
          {result.status === "SUCCEEDED" && result.serviceId && <a className="button" href={`/service/${result.serviceId}`} target="_blank" rel="noopener noreferrer">ورود به فضای اختصاصی سرویس ↗</a>}
          <Link className="button button-secondary" to="/account/orders">مشاهده سفارش‌ها</Link>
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

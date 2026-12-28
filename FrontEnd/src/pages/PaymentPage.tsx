import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';
import type { Order } from '../types';
import { formatPrice } from '../utils/format';

interface GatewayTransaction {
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

const DEMO_CARD = '0000 0000 0000 0000';
const DEMO_OTP = '123456';

function formatRemaining(seconds: number) {
  const safe = Math.max(0, seconds);
  return `${String(Math.floor(safe / 60)).padStart(2, '0')}:${String(safe % 60).padStart(2, '0')}`;
}

export default function PaymentPage() {
  const { orderId = '' } = useParams();
  const queryClient = useQueryClient();
  const [result, setResult] = useState<PaymentResult | null>(null);
  const [otp, setOtp] = useState(DEMO_OTP);
  const [remaining, setRemaining] = useState(0);
  const [copied, setCopied] = useState(false);

  const orderQuery = useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => (await api.get<{ order: Order }>(`/account/orders/${orderId}`)).data.order,
    enabled: Boolean(orderId),
    retry: 1,
  });

  const start = useMutation({
    mutationFn: async () => (await api.post<{ payment: GatewayTransaction }>(
      `/account/payments/orders/${orderId}/simulated`,
    )).data.payment,
  });

  const finish = useMutation({
    mutationFn: async (outcome: 'SUCCESS' | 'FAILED') => {
      if (!start.data) throw new Error('ابتدا تراکنش را آغاز کنید.');
      return (await api.post<{ result: PaymentResult }>(
        `/account/payments/${start.data.id}/complete`,
        { outcome },
      )).data.result;
    },
    onSuccess: async (paymentResult) => {
      setResult(paymentResult);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['order', orderId] }),
        queryClient.invalidateQueries({ queryKey: ['services'] }),
      ]);
      if (paymentResult.status === 'SUCCEEDED') {
        window.opener?.postMessage(
          { type: 'elemenhost:service-created', serviceId: paymentResult.serviceId },
          window.location.origin,
        );
      }
    },
  });

  const expiresAt = start.data?.expiresAt;
  useEffect(() => {
    if (!expiresAt || result) return;
    const update = () => setRemaining(Math.max(0, Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt, result]);

  const order = orderQuery.data;
  const transaction = start.data;
  const busy = start.isPending || finish.isPending;
  const otpValid = otp === DEMO_OTP;
  const canConfirm = Boolean(transaction) && otpValid && remaining > 0 && !busy;

  const copyReference = async () => {
    if (!transaction?.gatewayReference) return;
    try {
      await navigator.clipboard.writeText(transaction.gatewayReference);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <main className="gateway-shell" dir="rtl">
      <Seo title="درگاه پرداخت | ElemenHost" description="صفحه مستقل پرداخت سفارش ElemenHost." path={`/payment/${orderId}`} />
      <header className="gateway-header">
        <Link to="/" className="gateway-brand"><span className="gateway-brand-mark">E</span><span><b>ElemenHost</b><small>Secure Checkout</small></span></Link>
        <div className="gateway-header-meta"><span className="gateway-lock">▣ اتصال امن</span><span className="gateway-env">محیط پرداخت نمایشی</span></div>
      </header>

      <div className="gateway-container">
        <div className="gateway-page-heading">
          <div><span className="gateway-eyebrow">PAYMENT CENTER / CHECKOUT</span><h1>تکمیل پرداخت سفارش</h1><p>پرداخت در صفحه‌ای مستقل انجام می‌شود و وضعیت سفارش پس از تأیید ثبت خواهد شد.</p></div>
          <img className="gateway-hero-art" src="/elemenhost-orbit.svg" alt="نشان اختصاصی ElemenHost" />
        </div>

        <div className="gateway-steps" aria-label="مراحل پرداخت">
          <div className="is-complete"><i>✓</i><span>ثبت سفارش</span></div><b />
          <div className={transaction ? 'is-complete' : 'is-current'}><i>{transaction ? '✓' : '۲'}</i><span>درگاه بانکی</span></div><b />
          <div className={result?.status === 'SUCCEEDED' ? 'is-complete' : result ? 'is-current' : ''}><i>{result?.status === 'SUCCEEDED' ? '✓' : '۳'}</i><span>نتیجه پرداخت</span></div>
        </div>

        {orderQuery.isLoading && <div className="gateway-state-card"><span className="gateway-spinner" /><p>در حال دریافت اطلاعات سفارش…</p></div>}
        {orderQuery.isError && <div className="gateway-state-card gateway-error"><h2>سفارش دریافت نشد</h2><p>{getErrorMessage(orderQuery.error)}</p><Link className="gateway-secondary-button" to="/account/orders">بازگشت به سفارش‌ها</Link></div>}

        {order && (
          <div className="gateway-layout">
            <section className="gateway-main-column">
              <article className="gateway-bank-card">
                <div className="gateway-bank-top">
                  <div className="gateway-bank-emblem"><span>ش</span></div>
                  <div className="gateway-bank-title"><b>شبکه پرداخت شتاب</b><small>درگاه بانکی اختصاصی ElemenHost</small></div>
                  <span className="gateway-demo-tag">DEMO</span>
                </div>

                {order.status !== 'PENDING' && !result && (
                  <div className="gateway-result gateway-result-neutral"><div className="gateway-result-icon">i</div><h2>این سفارش آماده پرداخت نیست</h2><p>وضعیت فعلی سفارش: {order.status}</p><Link className="gateway-primary-button" to="/account/orders">مشاهده سفارش‌ها</Link></div>
                )}

                {order.status === 'PENDING' && !result && !transaction && (
                  <div className="gateway-connect">
                    <div className="gateway-step-number">01 / CONNECT</div><h2>آماده اتصال به درگاه</h2>
                    <p>با ادامه، یک تراکنش آزمایشی برای همین سفارش ایجاد می‌شود. هیچ وجه واقعی منتقل نخواهد شد.</p>
                    <div className="gateway-security-points"><span>✓ شناسه سفارش بررسی می‌شود</span><span>✓ مبلغ از اطلاعات ثبت‌شده سفارش خوانده می‌شود</span><span>✓ نتیجه در سوابق سفارش ذخیره می‌شود</span></div>
                    <button className="gateway-primary-button gateway-wide" type="button" disabled={start.isPending} onClick={() => start.mutate()}>{start.isPending ? 'در حال برقراری ارتباط…' : 'اتصال به درگاه پرداخت'} <span>←</span></button>
                    {start.isError && <p className="gateway-inline-error">{getErrorMessage(start.error)}</p>}
                  </div>
                )}

                {order.status === 'PENDING' && transaction && !result && (
                  <div className="gateway-form">
                    <div className="gateway-transaction-line"><span><i className="gateway-live-dot" /> تراکنش آماده تأیید</span><b dir="ltr">{formatRemaining(remaining)}</b></div>
                    <div className="gateway-card-preview">
                      <div className="gateway-card-preview-top"><span>DEMO BANK</span><span>•••</span></div>
                      <strong dir="ltr">{DEMO_CARD}</strong>
                      <div className="gateway-card-preview-bottom"><span>ELEMENHOST TEST CARD</span><b>TEST</b></div>
                    </div>
                    <div className="gateway-form-heading"><div><span className="gateway-step-number">02 / VERIFY</span><h2>تأیید هویت دارنده کارت</h2></div><span className="gateway-otp-icon">⌑</span></div>
                    <label className="gateway-input-label" htmlFor="gateway-otp">رمز یک‌بارمصرف آزمایشی</label>
                    <input id="gateway-otp" className="gateway-otp-input" dir="ltr" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))} />
                    <div className="gateway-hint">رمز تست: <b dir="ltr">{DEMO_OTP}</b> <span>· فقط برای این محیط نمایشی</span></div>
                    <div className="gateway-reference-row"><span>شماره پیگیری</span><b dir="ltr">{transaction.gatewayReference}</b><button type="button" onClick={copyReference}>{copied ? 'کپی شد ✓' : 'کپی'}</button></div>
                    {remaining <= 0 && <p className="gateway-inline-error">مهلت تراکنش تمام شده؛ صفحه را تازه‌سازی کن و دوباره تلاش کن.</p>}
                    {!otpValid && <p className="gateway-inline-error">رمز واردشده با رمز تست مطابقت ندارد.</p>}
                    <button className="gateway-primary-button gateway-wide" type="button" disabled={!canConfirm} onClick={() => finish.mutate('SUCCESS')}>{finish.isPending ? 'در حال ثبت نتیجه…' : 'تأیید و تکمیل پرداخت'} <span>←</span></button>
                    <button className="gateway-decline-button" type="button" disabled={busy || remaining <= 0} onClick={() => finish.mutate('FAILED')}>لغو تراکنش / شبیه‌سازی پاسخ ناموفق بانک</button>
                    {finish.isError && <p className="gateway-inline-error">{getErrorMessage(finish.error)}</p>}
                  </div>
                )}

                {result && (
                  <div className={`gateway-result ${result.status === 'SUCCEEDED' ? 'gateway-result-success' : 'gateway-result-failed'}`}>
                    <div className="gateway-result-icon">{result.status === 'SUCCEEDED' ? '✓' : '×'}</div>
                    <span className="gateway-step-number">03 / PAYMENT RESULT</span>
                    <h2>{result.status === 'SUCCEEDED' ? 'پرداخت با موفقیت ثبت شد' : 'تراکنش ناموفق بود'}</h2>
                    <p>{result.expired ? 'مهلت تراکنش به پایان رسیده است.' : result.status === 'SUCCEEDED' ? 'نتیجه تراکنش ثبت شد و سفارش برای فعال‌سازی سرویس ارسال شد.' : 'سفارشت پرداخت نشده و می‌توانی دوباره تلاش کنی.'}</p>
                    <div className="gateway-reference-row"><span>کد پیگیری</span><b dir="ltr">{result.reference}</b></div>
                    {result.status === 'SUCCEEDED' && result.serviceId && <a className="gateway-primary-button gateway-wide" href={`/service/${result.serviceId}`} target="_blank" rel="noopener noreferrer">ورود به پنل سرویس <span>↗</span></a>}
                    {result.status === 'FAILED' && <button className="gateway-primary-button gateway-wide" type="button" onClick={() => { setResult(null); setOtp(DEMO_OTP); start.reset(); finish.reset(); }}>تلاش مجدد</button>}
                    <Link className="gateway-secondary-button gateway-wide" to="/account/orders">مشاهده سفارش‌ها</Link>
                  </div>
                )}
              </article>
              <div className="gateway-footnote"><span>▣</span><p>این صفحه از اطلاعات کارت واقعی استفاده نمی‌کند. هیچ اطلاعات بانکی دریافت یا ذخیره نمی‌شود و نتیجه پرداخت فقط در محیط تست ElemenHost ثبت می‌شود.</p></div>
            </section>

            <aside className="gateway-summary">
              <div className="gateway-summary-heading"><span>INVOICE SUMMARY</span><b>فاکتور سفارش</b></div>
              <div className="gateway-product-line"><div className="gateway-product-icon">EH</div><div><b>{order.productName}</b><small>{order.planName}</small></div></div>
              <div className="gateway-summary-details"><div><span>شناسه سفارش</span><b dir="ltr">{order.id.slice(0, 8).toUpperCase()}</b></div><div><span>وضعیت</span><b className={order.status === 'PENDING' ? 'gateway-pending' : 'gateway-paid'}>{order.status === 'PENDING' ? 'در انتظار پرداخت' : order.status}</b></div><div><span>تاریخ ثبت</span><b>{new Date(order.createdAt).toLocaleDateString('fa-IR')}</b></div><div><span>روش پرداخت</span><b>درگاه شتاب · تست</b></div></div>
              <div className="gateway-total"><span>مبلغ نهایی</span><strong>{formatPrice(order.total, order.currency)}</strong></div>
              <div className="gateway-support"><span>؟</span><div><b>نیاز به راهنمایی داری؟</b><small>از پنل کاربری با پشتیبانی در ارتباط باش.</small><Link to="/account/tickets">مرکز پشتیبانی</Link></div></div>
              <Link className="gateway-back-link" to="/account/orders">← بازگشت به پنل سفارش‌ها</Link>
            </aside>
          </div>
        )}
      </div>
      <footer className="gateway-footer"><span>© ElemenHost</span><span>Secure Checkout Experience</span><Link to="/privacy">حریم خصوصی</Link></footer>
    </main>
  );
}

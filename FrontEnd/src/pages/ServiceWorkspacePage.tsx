import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../services/api';

type ServiceWorkspace = {
  id: string; hostname: string; domain: string | null; status: string;
  resources: Record<string, unknown>; controlState: Record<string, unknown>;
  productSlug: string; productName: string; planName: string; provisionedAt: string | null;
};
type TerminalLine = { command: string; output: string; createdAt?: string };
const navItems = [
  ['overview', 'نمای کلی'], ['files', 'مدیریت فایل'], ['databases', 'پایگاه داده'],
  ['domains', 'دامنه‌ها و DNS'], ['email', 'ایمیل‌ها'], ['security', 'امنیت و SSL'],
  ['backups', 'پشتیبان‌گیری'], ['metrics', 'مصرف منابع'], ['terminal', 'ترمینال'],
] as const;

export default function ServiceWorkspacePage() {
  const { serviceId = '' } = useParams();
  const client = useQueryClient();
  const [active, setActive] = useState<(typeof navItems)[number][0]>('overview');
  const [command, setCommand] = useState('help');
  const [terminal, setTerminal] = useState<TerminalLine[]>([]);
  const serviceQuery = useQuery({
    queryKey: ['service-workspace', serviceId],
    queryFn: async () => (await api.get<{ service: ServiceWorkspace; terminalHistory: TerminalLine[] }>(`/service-control/${serviceId}`)).data,
    enabled: Boolean(serviceId),
  });
  const action = useMutation({
    mutationFn: async (name: string) => (await api.post(`/service-control/${serviceId}/actions`, { action: name })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['service-workspace', serviceId] }),
  });
  const terminalMutation = useMutation({
    mutationFn: async (value: string) => (await api.post<TerminalLine & { executed: boolean }>(`/service-control/${serviceId}/terminal`, { command: value })).data,
    onSuccess: (line) => { setTerminal((old) => [...old, line]); setCommand(''); },
  });
  const service = serviceQuery.data?.service;
  const history = useMemo(() => [...(serviceQuery.data?.terminalHistory ?? []), ...terminal], [serviceQuery.data, terminal]);
  const runCommand = (event: React.FormEvent) => {
    event.preventDefault();
    if (command.trim()) terminalMutation.mutate(command.trim());
  };
  const features = service?.resources ?? {};
  const bytes = (value: unknown) => value === undefined || value === null ? '—' : String(value);
  const title = navItems.find(([key]) => key === active)?.[1] ?? 'نمای کلی';

  if (serviceQuery.isLoading) return <main className="workspace-loading">در حال بارگذاری فضای سرویس…</main>;
  if (serviceQuery.isError || !service) return <main className="container section"><div className="card"><h1>دسترسی به سرویس ممکن نیست</h1><p>{getErrorMessage(serviceQuery.error)}</p><Link className="button" to="/account/services">بازگشت به سرویس‌ها</Link></div></main>;

  return (
    <main className="service-workspace" dir="rtl">
      <aside className="workspace-sidebar">
        <Link className="workspace-brand" to="/account/services"><span>EH</span><b>ELEМEN HOST</b></Link>
        <div className="workspace-service-id"><small>فضای اختصاصی سرویس</small><strong>{service.productName}</strong><span>{service.planName}</span></div>
        <nav>{navItems.map(([key, label]) => <button key={key} className={active === key ? 'active' : ''} onClick={() => setActive(key)}>{label}</button>)}</nav>
        <Link className="workspace-back" to="/account/services">بازگشت به پنل کاربری</Link>
      </aside>
      <section className="workspace-main">
        <header className="workspace-topbar">
          <div><small>ELEМEN HOST APP / {service.hostname}</small><h1>{title}</h1></div>
          <div className="workspace-top-actions"><span className="workspace-online">● فعال</span><button onClick={() => serviceQuery.refetch()}>به‌روزرسانی</button></div>
        </header>
        <div className="workspace-notice">محیط نمایشی تعاملی — ابزارها و خروجی‌ها برای تجربه پنل کاربری ارائه شده‌اند و به سرور یا فایل‌های واقعی متصل نیستند.</div>

        {active === 'overview' && <>
          <div className="workspace-welcome"><div><span className="workspace-kicker">SERVICE CONTROL CENTER</span><h2>سلام، سرویس شما آماده است.</h2><p>وضعیت و امکانات سرویس خود را از این فضا مدیریت کنید.</p></div><div className="workspace-host-icon">⌘</div></div>
          <div className="workspace-stat-grid">
            <article><small>وضعیت سرویس</small><strong>فعال</strong><span>{service.hostname}</span></article>
            <article><small>فضای ذخیره‌سازی</small><strong>{bytes(features.storageMb)} MB</strong><span>فضای اختصاص‌یافته</span></article>
            <article><small>حافظه RAM</small><strong>{bytes(features.ramMb)} MB</strong><span>منابع پلن</span></article>
            <article><small>پردازنده</small><strong>{bytes(features.cpuCores)} vCPU</strong><span>هسته پردازشی</span></article>
          </div>
          <div className="workspace-card-grid">
            <article className="workspace-card"><h3>مدیریت فایل</h3><p>مشاهده ساختار پوشه‌ها و فایل‌های وب‌سایت</p><button onClick={() => setActive('files')}>باز کردن</button></article>
            <article className="workspace-card"><h3>پایگاه داده</h3><p>مدیریت پایگاه‌های داده و کاربران</p><button onClick={() => setActive('databases')}>باز کردن</button></article>
            <article className="workspace-card"><h3>امنیت و SSL</h3><p>بررسی وضعیت گواهی و تنظیمات امنیتی</p><button onClick={() => setActive('security')}>باز کردن</button></article>
            <article className="workspace-card"><h3>ترمینال Linux</h3><p>دسترسی به محیط خط فرمان با دستورات مجاز</p><button onClick={() => setActive('terminal')}>باز کردن ترمینال</button></article>
          </div>
        </>}

        {active === 'files' && <section className="workspace-panel"><h2>مدیریت فایل</h2><p>مسیر اصلی وب‌سایت: <code>/home/elemenhost/public_html</code></p><div className="workspace-file-list">{[['📁','assets/','پوشه'],['📁','css/','پوشه'],['📁','images/','پوشه'],['📁','js/','پوشه'],['📄','index.html','HTML · 4.2 KB'],['📄','robots.txt','متن · 0.4 KB'],['📄','.htaccess','پیکربندی · 1.1 KB']].map(([icon,name,meta]) => <div key={name}><span>{icon} {name}</span><small>{meta}</small></div>)}</div><div className="workspace-toolbar"><button onClick={() => action.mutate('create-backup')}>تهیه نسخه پشتیبان</button><button onClick={() => action.mutate('clear-cache')}>پاک‌سازی کش</button></div></section>}
        {active === 'databases' && <section className="workspace-panel"><h2>پایگاه‌های داده</h2><p>مدیریت دیتابیس‌ها و کاربران متصل به سرویس</p><div className="table-wrap"><table><thead><tr><th>نام پایگاه داده</th><th>موتور</th><th>حجم</th><th>وضعیت</th></tr></thead><tbody><tr><td>eh_{service.id.replace(/-/g,'').slice(0,8)}_main</td><td>PostgreSQL 16</td><td>24 MB</td><td>فعال</td></tr><tr><td>eh_cache</td><td>Redis 7</td><td>8 MB</td><td>فعال</td></tr></tbody></table></div></section>}
        {active === 'domains' && <section className="workspace-panel"><h2>دامنه‌ها و DNS</h2><p>دامنه اصلی: <b dir="ltr">{service.domain ?? service.hostname}</b></p><div className="workspace-dns-row"><b>A</b><span dir="ltr">@</span><code>192.0.2.24</code><small>پیش‌فرض</small></div><div className="workspace-dns-row"><b>CNAME</b><span dir="ltr">www</span><code>{service.hostname}</code><small>پیش‌فرض</small></div></section>}
        {active === 'email' && <section className="workspace-panel"><h2>حساب‌های ایمیل</h2><p>حساب‌های ایمیل متصل به دامنه</p><div className="workspace-empty">هنوز حساب ایمیلی ساخته نشده است.</div><button onClick={() => action.mutate('restart-service')}>همگام‌سازی سرویس ایمیل</button></section>}
        {active === 'security' && <section className="workspace-panel"><h2>امنیت و گواهی SSL</h2><div className="workspace-security-row"><span>گواهی SSL</span><b>فعال</b><small>اعتبار تا ۹۰ روز آینده</small></div><div className="workspace-security-row"><span>فایروال برنامه</span><b>فعال</b><small>قواعد پایه امنیتی</small></div><div className="workspace-security-row"><span>محافظت ورود</span><b>فعال</b><small>محدودسازی تلاش‌های ناموفق</small></div><button onClick={() => action.mutate('refresh-ssl')}>به‌روزرسانی وضعیت SSL</button></section>}
        {active === 'backups' && <section className="workspace-panel"><h2>نسخه‌های پشتیبان</h2><p>مدیریت نقاط بازیابی سرویس</p><button onClick={() => action.mutate('create-backup')}>ایجاد نسخه جدید</button><div className="workspace-empty">فهرست نسخه‌ها پس از ایجاد نمایش داده می‌شود.</div></section>}
        {active === 'metrics' && <section className="workspace-panel"><h2>مصرف منابع</h2><div className="workspace-meter"><div><span>CPU</span><b>18%</b></div><progress value="18" max="100" /></div><div className="workspace-meter"><div><span>RAM</span><b>34%</b></div><progress value="34" max="100" /></div><div className="workspace-meter"><div><span>فضای دیسک</span><b>22%</b></div><progress value="22" max="100" /></div><div className="workspace-meter"><div><span>پهنای باند ماهانه</span><b>12%</b></div><progress value="12" max="100" /></div></section>}
        {active === 'terminal' && <section className="workspace-panel terminal-panel"><div className="terminal-heading"><div><h2>Linux Terminal</h2><small>{service.hostname} · shell session</small></div><span>● connected</span></div><div className="terminal-output" aria-live="polite"><div>ElemenHost Linux Environment [Kernel 6.8.0]</div><div>برای مشاهده دستورات مجاز، help را وارد کنید.</div>{history.map((line,index) => <div key={index}><p><i>$</i> {line.command}</p><pre>{line.output}</pre></div>)}</div><form className="terminal-input" onSubmit={runCommand}><span>$</span><input aria-label="دستور ترمینال" autoComplete="off" value={command} onChange={(event) => setCommand(event.target.value)} placeholder="help" /><button disabled={terminalMutation.isPending}>اجرا</button></form>{terminalMutation.isError && <p className="form-error">{getErrorMessage(terminalMutation.error)}</p>}</section>}
        {action.isError && <p className="form-error">{getErrorMessage(action.error)}</p>}
        {action.isSuccess && <p className="form-success">{(action.data as { message?: string })?.message}</p>}
      </section>
    </main>
  );
}

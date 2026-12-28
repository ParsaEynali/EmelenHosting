import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../services/api';

type ServiceWorkspace = {
  id: string;
  hostname: string;
  domain: string | null;
  status: string;
  resources: Record<string, unknown>;
  controlState: Record<string, unknown>;
  productSlug: string;
  productName: string;
  planName: string;
  provisionedAt: string | null;
};
type TerminalLine = { command: string; output: string; createdAt?: string; clear?: boolean };
type ResourceInput = { type: 'database' | 'domain' | 'email' | 'ftp'; name: string };
type FileInput = { name: string; kind: 'file' | 'directory'; content: string };
type Tab = 'overview' | 'activity' | 'files' | 'databases' | 'domains' | 'email' | 'ftp' | 'apps' | 'security' | 'backups' | 'metrics' | 'cron' | 'terminal';

const navItems: Array<[Tab, string]> = [
  ['overview', 'نمای کلی'],
  ['activity', 'گزارش فعالیت'],
  ['files', 'مدیریت فایل'],
  ['databases', 'پایگاه داده'],
  ['domains', 'دامنه و DNS'],
  ['email', 'حساب‌های ایمیل'],
  ['ftp', 'حساب‌های FTP'],
  ['apps', 'نصب برنامه'],
  ['security', 'امنیت و SSL'],
  ['backups', 'پشتیبان‌گیری'],
  ['metrics', 'مصرف منابع'],
  ['cron', 'وظایف زمان‌بندی‌شده'],
  ['terminal', 'ترمینال Linux'],
];

function asRows(value: unknown): Array<Record<string, unknown>> {
  return Array.isArray(value) ? value as Array<Record<string, unknown>> : [];
}
function text(value: unknown, fallback = '—') {
  return value === undefined || value === null || value === '' ? fallback : String(value);
}
function formatBytes(value: unknown) {
  const size = Number(value);
  if (!Number.isFinite(size) || size <= 0) return '0 MB';
  if (size >= 1024) return (size / 1024).toFixed(1) + ' GB';
  return size.toLocaleString('en-US') + ' MB';
}
function formatFileSize(value: unknown) {
  if (typeof value === 'string' && !/^\\d+(\\.\\d+)?$/.test(value)) return value;
  const size = Number(value);
  if (!Number.isFinite(size) || size <= 0) return '0 B';
  if (size < 1024) return size + ' B';
  if (size < 1024 * 1024) return (size / 1024).toFixed(1) + ' KB';
  return (size / (1024 * 1024)).toFixed(1) + ' MB';
}

export default function ServiceWorkspacePage() {
  const { serviceId = '' } = useParams();
  const client = useQueryClient();
  const [active, setActive] = useState<Tab>('overview');
  const [command, setCommand] = useState('help');
  const [terminal, setTerminal] = useState<TerminalLine[]>([]);
  const [resourceName, setResourceName] = useState('');
  const [fileName, setFileName] = useState('');
  const [fileContent, setFileContent] = useState('');
  const [fileKind, setFileKind] = useState<'file' | 'directory'>('file');
  const [hostnameCopied, setHostnameCopied] = useState(false);

  const serviceQuery = useQuery({
    queryKey: ['service-workspace', serviceId],
    queryFn: async () => (await api.get<{ service: ServiceWorkspace; terminalHistory: TerminalLine[] }>(`/service-control/${serviceId}`)).data,
    enabled: Boolean(serviceId),
  });

  const action = useMutation({
    mutationFn: async (name: string) => (await api.post<{ message: string }>(`/service-control/${serviceId}/actions`, { action: name })).data,
    onSuccess: () => client.invalidateQueries({ queryKey: ['service-workspace', serviceId] }),
  });
  const resourceMutation = useMutation({
    mutationFn: async (input: ResourceInput) => (await api.post(`/service-control/${serviceId}/resources`, input)).data,
    onSuccess: () => {
      setResourceName('');
      void client.invalidateQueries({ queryKey: ['service-workspace', serviceId] });
    },
  });
  const fileMutation = useMutation({
    mutationFn: async (input: FileInput) => (await api.post(`/service-control/${serviceId}/files`, input)).data,
    onSuccess: () => {
      setFileName('');
      setFileContent('');
      void client.invalidateQueries({ queryKey: ['service-workspace', serviceId] });
    },
  });
  const terminalMutation = useMutation({
    mutationFn: async (value: string) => (await api.post<TerminalLine>(`/service-control/${serviceId}/terminal`, { command: value })).data,
    onSuccess: (line) => {
      if (line.clear) setTerminal([]);
      else setTerminal((old) => [...old, line]);
      setCommand('');
    },
  });

  const service = serviceQuery.data?.service;
  const copyHostname = async () => {
    if (!service?.hostname) return;
    try {
      await navigator.clipboard.writeText(service.hostname);
      setHostnameCopied(true);
      window.setTimeout(() => setHostnameCopied(false), 1600);
    } catch { setHostnameCopied(false); }
  };
  const history = useMemo(
    () => [...(serviceQuery.data?.terminalHistory ?? []), ...terminal],
    [serviceQuery.data, terminal],
  );
  const runCommand = (event: FormEvent) => {
    event.preventDefault();
    if (command.trim()) terminalMutation.mutate(command.trim());
  };
  if (serviceQuery.isLoading) return <main className="workspace-loading">در حال بارگذاری فضای سرویس…</main>;
  if (serviceQuery.isError || !service) {
    return <main className="container section"><div className="card"><h1>دسترسی به سرویس ممکن نیست</h1><p>{getErrorMessage(serviceQuery.error)}</p><Link className="button" to="/account/services">بازگشت به سرویس‌ها</Link></div></main>;
  }

  const isVps = ['vps', 'special-personal-servers'].includes(service.productSlug);
  const isWordPress = ['wordpress-host', 'woocommerce-host'].includes(service.productSlug);
  const isNode = service.productSlug === 'nodejs-host';
  const isPython = service.productSlug === 'python-host';
  const state = service.controlState ?? {};
  const resources = service.resources ?? {};
  const databases = asRows(state.databases);
  const domains = asRows(state.domains);
  const emails = asRows(state.emailAccounts);
  const ftpAccounts = asRows(state.ftpAccounts);
  const files = asRows(state.files);
  const backups = asRows(state.backups);
  const cronJobs = asRows(state.cronJobs);
  const recentActions = asRows(state.lastActions).slice(0, 8);
  const serviceIsActive = service.status === 'ACTIVE';
  const title = navItems.find(([key]) => key === active)?.[1] ?? 'نمای کلی';
  const storageMb = Number(resources.storageMb ?? 5120);
  const usedStorageMb = Number(state.diskUsageMb ?? 64);
  const diskPercent = Math.min(100, Math.round((usedStorageMb / Math.max(1, storageMb)) * 100));
  const memoryMb = Number(resources.ramMb ?? 1024);
  const memoryPercent = Math.min(95, Math.max(12, Math.round(memoryMb ? 34 : 0)));
  const terminalHelp = isVps
    ? 'دستورات مدیریتی سیستم‌عامل: help, pwd, ls -la, whoami, id, hostname, uname -a, uptime, df -h, free -h, ps aux, top, ip a, date, cat /etc/os-release'
    : isNode
      ? 'دستورات کاربردی: help, pwd, ls, whoami, node -v, npm -v, ps aux, df -h'
      : isPython
        ? 'دستورات کاربردی: help, pwd, ls, whoami, python --version, pip --version, ps aux, df -h'
        : 'دستورات کاربردی: help, pwd, ls, whoami, php -v, node -v, python --version, df -h';

  const addResource = (type: ResourceInput['type']) => {
    if (resourceName.trim()) resourceMutation.mutate({ type, name: resourceName.trim() });
  };

  return (
    <main className="service-workspace" dir="rtl">
      <aside className="workspace-sidebar">
        <Link className="workspace-brand" to="/account/services"><span>EH</span><b>ELEMEN HOST APP</b></Link>
        <div className="workspace-service-id">
          <small>فضای اختصاصی سرویس</small>
          <strong>{service.productName}</strong>
          <span>{service.planName}</span>
          <small dir="ltr">{service.hostname}</small>
        </div>
        <nav>{navItems.map(([key, label]) => (
          <button key={key} className={active === key ? 'active' : ''} onClick={() => setActive(key)}>{label}</button>
        ))}</nav>
        <Link className="workspace-back" to="/account/services">بازگشت به پنل کاربری</Link>
      </aside>

      <section className="workspace-main">
        <header className="workspace-topbar">
          <div><small>ELEMEN HOST APP / {service.hostname}</small><h1>{title}</h1></div>
          <div className="workspace-top-actions"><span className={serviceIsActive ? 'workspace-online' : 'workspace-offline'}>● {serviceIsActive ? 'سرویس فعال' : service.status}</span><button className="workspace-copy-host" onClick={copyHostname}>{hostnameCopied ? 'کپی شد ✓' : 'کپی آدرس سرویس'}</button><button onClick={() => serviceQuery.refetch()}>به‌روزرسانی</button></div>
        </header>

        {active === 'overview' && <>
          <div className="workspace-welcome">
            <div><span className="workspace-kicker">SERVICE CONTROL CENTER</span><h2>{service.productName} شما آماده است.</h2><p>همه ابزارهای مدیریت سرویس از همین پنل در دسترس شما هستند.</p></div>
            <div className="workspace-host-icon">{isVps ? '⌘' : isWordPress ? 'W' : isNode ? 'JS' : isPython ? 'Py' : 'EH'}</div>
          </div>
          <div className="workspace-stat-grid">
            <article><small>وضعیت سرویس</small><strong>{serviceIsActive ? 'فعال' : service.status}</strong><span>{service.hostname}</span></article>
            <article><small>فضای دیسک</small><strong>{formatBytes(storageMb)}</strong><span>{formatBytes(usedStorageMb)} استفاده‌شده · {diskPercent}%</span></article>
            <article><small>حافظه RAM</small><strong>{formatBytes(memoryMb)}</strong><span>{text(resources.cpuCores, '1')} vCPU</span></article>
            <article><small>پهنای باند</small><strong>{text(resources.bandwidthGb, '100')} GB</strong><span>{text(state.bandwidthUsedGb, '0.4')} GB مصرف‌شده</span></article>
          </div>
          <div className="workspace-card-grid">
            <article className="workspace-card"><h3>مدیریت فایل</h3><p>فایل‌ها، پوشه‌ها و فایل اصلی وب‌سایت</p><button onClick={() => setActive('files')}>باز کردن</button></article>
            <article className="workspace-card"><h3>پایگاه داده</h3><p>ساخت دیتابیس و مدیریت کاربران پایگاه داده</p><button onClick={() => setActive('databases')}>باز کردن</button></article>
            <article className="workspace-card"><h3>دامنه‌ها و SSL</h3><p>دامنه‌های متصل، DNS و گواهی امنیتی</p><button onClick={() => setActive('domains')}>باز کردن</button></article>
            <article className="workspace-card"><h3>{isVps ? 'ترمینال سرور' : 'مدیریت Runtime'}</h3><p>{isVps ? 'فرمان‌های مدیریتی Linux و اطلاعات سیستم' : 'نسخه‌های PHP، Node.js و Python'}</p><button onClick={() => setActive(isVps ? 'terminal' : 'apps')}>باز کردن</button></article>
          </div>
          <div className="workspace-panel workspace-quick-actions">
            <div className="workspace-panel-heading"><div><h2>عملیات سریع</h2><p>دسترسی مستقیم به کارهای پرتکرار سرویس</p></div><button onClick={() => setActive('activity')}>مشاهده گزارش فعالیت ←</button></div>
            <div className="workspace-toolbar">
              <button onClick={() => action.mutate('create-backup')}>تهیه نسخه پشتیبان</button>
              <button onClick={() => action.mutate('clear-cache')}>پاک‌سازی کش</button>
              <button onClick={() => action.mutate('scan-security')}>بررسی امنیتی</button>
              <button onClick={() => action.mutate('restart-service')}>راه‌اندازی مجدد</button>
            </div>
            <div className="workspace-activity-strip"><span className="workspace-activity-dot" /> آخرین تغییرات و عملیات این سرویس در گزارش فعالیت ثبت می‌شوند.</div>
          </div>
        </>}

        {active === 'activity' && <section className="workspace-panel">
          <div className="workspace-panel-heading"><div><h2>گزارش فعالیت سرویس</h2><p>تاریخچه عملیات مدیریتی و فرمان‌های ثبت‌شده برای این سرویس</p></div><span className="workspace-path">ACTIVITY LOG</span></div>
          <h3 className="workspace-subheading">عملیات مدیریتی</h3>
          <div className="workspace-audit-list">
            {recentActions.map((entry, index) => <article key={String(entry.id ?? index)}><span className="workspace-audit-icon">✓</span><div><b>{text(entry.label, text(entry.action, 'عملیات سرویس'))}</b><small>{entry.at ? new Date(String(entry.at)).toLocaleString('fa-IR') : 'زمان ثبت نشده'}</small></div><code>{text(entry.action)}</code></article>)}
            {!recentActions.length && <div className="workspace-empty">هنوز عملیات مدیریتی ثبت نشده است.</div>}
          </div>
          <h3 className="workspace-subheading">تاریخچه ترمینال</h3>
          <div className="workspace-audit-list workspace-terminal-audit">
            {(serviceQuery.data?.terminalHistory ?? []).slice(-12).reverse().map((entry, index) => <article key={index}><span className="workspace-audit-icon">$</span><div><b dir="ltr">{entry.command}</b><small>{entry.createdAt ? new Date(entry.createdAt).toLocaleString('fa-IR') : '—'}</small><pre>{entry.output}</pre></div></article>)}
            {!(serviceQuery.data?.terminalHistory ?? []).length && <div className="workspace-empty">هنوز فرمانی در ترمینال ثبت نشده است.</div>}
          </div>
        </section>}

        {active === 'files' && <section className="workspace-panel">
          <div className="workspace-panel-heading"><div><h2>مدیریت فایل</h2><p>مسیر اصلی وب‌سایت: <code>/home/elemenhost/public_html</code></p></div><span className="workspace-path">File Manager</span></div>
          <div className="workspace-file-list">
            {files.map((file, index) => <div key={String(file.name ?? index)}><span>{file.kind === 'directory' ? '📁' : '📄'} {text(file.name)}</span><small>{file.kind === 'directory' ? 'پوشه' : formatFileSize(file.size)}</small></div>)}
            {!files.length && <div>هنوز فایلی ثبت نشده است.</div>}
          </div>
          <form className="workspace-create-form" onSubmit={(event) => { event.preventDefault(); fileMutation.mutate({ name: fileName, kind: fileKind, content: fileContent }); }}>
            <h3>ایجاد فایل یا پوشه</h3>
            <div className="workspace-form-grid">
              <input required value={fileName} onChange={(event) => setFileName(event.target.value)} placeholder="index.html" />
              <select value={fileKind} onChange={(event) => setFileKind(event.target.value as 'file' | 'directory')}><option value="file">فایل</option><option value="directory">پوشه</option></select>
            </div>
            {fileKind === 'file' && <textarea rows={4} value={fileContent} onChange={(event) => setFileContent(event.target.value)} placeholder="محتوای فایل..." />}
            <button disabled={fileMutation.isPending || !fileName.trim()}>{fileMutation.isPending ? 'در حال ذخیره...' : 'ایجاد'}</button>
            {fileMutation.isError && <p className="form-error">{getErrorMessage(fileMutation.error)}</p>}
          </form>
          <div className="workspace-toolbar"><button onClick={() => action.mutate('create-backup')}>تهیه نسخه پشتیبان</button><button onClick={() => action.mutate('clear-cache')}>پاک‌سازی کش</button></div>
        </section>}

        {active === 'databases' && <section className="workspace-panel">
          <h2>پایگاه‌های داده</h2><p>پایگاه داده و کاربر جداگانه برای اپلیکیشن خود بسازید.</p>
          <div className="table-wrap"><table><thead><tr><th>نام پایگاه داده</th><th>موتور</th><th>حجم</th><th>وضعیت</th></tr></thead><tbody>
            {databases.map((db, i) => <tr key={String(db.name ?? i)}><td dir="ltr">{text(db.name)}</td><td>{text(db.engine, 'PostgreSQL 16')}</td><td>{text(db.sizeMb, '0')} MB</td><td><span className="workspace-online">فعال</span></td></tr>)}
            {!databases.length && <tr><td colSpan={4}>پایگاه داده‌ای وجود ندارد.</td></tr>}
          </tbody></table></div>
          <form className="workspace-inline-form" onSubmit={(event) => { event.preventDefault(); addResource('database'); }}>
            <input required value={resourceName} onChange={(event) => setResourceName(event.target.value)} placeholder="نام دیتابیس جدید" />
            <button disabled={resourceMutation.isPending}>ساخت پایگاه داده</button>
          </form>
          {resourceMutation.isError && <p className="form-error">{getErrorMessage(resourceMutation.error)}</p>}
        </section>}

        {active === 'domains' && <section className="workspace-panel">
          <h2>دامنه‌ها و DNS</h2><p>مدیریت دامنه اصلی و دامنه‌های متصل به سرویس</p>
          <div className="table-wrap"><table><thead><tr><th>دامنه</th><th>نوع</th><th>نشانی مقصد</th><th>وضعیت</th></tr></thead><tbody>
            {domains.map((domain, i) => <tr key={String(domain.name ?? i)}><td dir="ltr">{text(domain.name)}</td><td>{text(domain.type, 'Addon')}</td><td dir="ltr">{text(domain.dns, '192.0.2.24')}</td><td>فعال</td></tr>)}
          </tbody></table></div>
          <div className="workspace-dns-row"><b>A</b><span dir="ltr">@</span><code>192.0.2.24</code><small>رکورد اصلی</small></div>
          <div className="workspace-dns-row"><b>CNAME</b><span dir="ltr">www</span><code>{service.hostname}</code><small>زیر دامنه www</small></div>
          <form className="workspace-inline-form" onSubmit={(event) => { event.preventDefault(); addResource('domain'); }}>
            <input required value={resourceName} onChange={(event) => setResourceName(event.target.value)} placeholder="example.com" />
            <button disabled={resourceMutation.isPending}>افزودن دامنه</button>
          </form>
          {resourceMutation.isError && <p className="form-error">{getErrorMessage(resourceMutation.error)}</p>}
        </section>}

        {active === 'email' && <section className="workspace-panel">
          <h2>حساب‌های ایمیل</h2><p>ایجاد صندوق ایمیل با فضای اختصاص‌یافته</p>
          <div className="table-wrap"><table><thead><tr><th>نشانی ایمیل</th><th>فضا</th><th>مصرف</th><th>وضعیت</th></tr></thead><tbody>
            {emails.map((mail, i) => <tr key={String(mail.address ?? i)}><td dir="ltr">{text(mail.address)}</td><td>{text(mail.quotaMb, '1024')} MB</td><td>{text(mail.usedMb, '0')} MB</td><td>فعال</td></tr>)}
            {!emails.length && <tr><td colSpan={4}>حساب ایمیلی ایجاد نشده است.</td></tr>}
          </tbody></table></div>
          <form className="workspace-inline-form" onSubmit={(event) => { event.preventDefault(); addResource('email'); }}>
            <input required value={resourceName} onChange={(event) => setResourceName(event.target.value)} placeholder="info@example.com" />
            <button disabled={resourceMutation.isPending}>ایجاد حساب ایمیل</button>
          </form>
          {resourceMutation.isError && <p className="form-error">{getErrorMessage(resourceMutation.error)}</p>}
        </section>}

        {active === 'ftp' && <section className="workspace-panel">
          <h2>حساب‌های FTP</h2><p>مدیریت دسترسی انتقال فایل</p>
          <div className="table-wrap"><table><thead><tr><th>نام کاربری</th><th>مسیر دسترسی</th><th>وضعیت</th></tr></thead><tbody>
            {ftpAccounts.map((ftp, i) => <tr key={String(ftp.username ?? i)}><td dir="ltr">{text(ftp.username)}</td><td dir="ltr">{text(ftp.directory, '/public_html')}</td><td>فعال</td></tr>)}
            {!ftpAccounts.length && <tr><td colSpan={3}>حساب FTP ایجاد نشده است.</td></tr>}
          </tbody></table></div>
          <form className="workspace-inline-form" onSubmit={(event) => { event.preventDefault(); addResource('ftp'); }}>
            <input required value={resourceName} onChange={(event) => setResourceName(event.target.value)} placeholder="ftp_user" />
            <button disabled={resourceMutation.isPending}>ایجاد حساب FTP</button>
          </form>
          {resourceMutation.isError && <p className="form-error">{getErrorMessage(resourceMutation.error)}</p>}
        </section>}

        {active === 'apps' && <section className="workspace-panel">
          <h2>برنامه‌ها و Runtime</h2><p>نسخه‌ها و ابزارهای متداول در سرویس شما</p>
          <div className="workspace-runtime-grid">
            <article><small>PHP</small><strong>{text(state.phpVersion, '8.3')}</strong><span>{isWordPress ? 'مناسب WordPress و WooCommerce' : 'Runtime PHP'}</span></article>
            <article><small>Node.js</small><strong>{text(state.nodeVersion, '22 LTS')}</strong><span>{isNode ? 'محیط اصلی سرویس' : 'قابل استفاده برای ابزارهای جانبی'}</span></article>
            <article><small>Python</small><strong>{text(state.pythonVersion, '3.12')}</strong><span>{isPython ? 'محیط اصلی سرویس' : 'Runtime پایتون'}</span></article>
          </div>
          {isWordPress && <div className="workspace-app-card"><b>WordPress Toolkit</b><span>مدیریت نصب، به‌روزرسانی و کش وردپرس</span><button onClick={() => action.mutate('deploy-app')}>بررسی به‌روزرسانی‌ها</button></div>}
          {isNode && <div className="workspace-app-card"><b>Node.js Application Manager</b><span>مدیریت اپلیکیشن، نسخه Node و وضعیت پردازه</span><button onClick={() => action.mutate('restart-service')}>راه‌اندازی مجدد اپلیکیشن</button></div>}
          {isPython && <div className="workspace-app-card"><b>Python Environment Manager</b><span>مدیریت محیط مجازی و وابستگی‌های Python</span><button onClick={() => action.mutate('restart-service')}>راه‌اندازی مجدد اپلیکیشن</button></div>}
          {isVps && <div className="workspace-app-card"><b>Linux Server</b><span>سیستم‌عامل سرور و سرویس‌های نصب‌شده</span><button onClick={() => setActive('terminal')}>باز کردن ترمینال</button></div>}
        </section>}

        {active === 'security' && <section className="workspace-panel">
          <h2>امنیت و گواهی SSL</h2>
          <div className="workspace-security-row"><span>گواهی SSL</span><b>{state.sslEnabled === false ? 'غیرفعال' : 'فعال'}</b><small>گواهی اصلی دامنه</small></div>
          <div className="workspace-security-row"><span>فایروال</span><b>فعال</b><small>قواعد پایه دسترسی شبکه</small></div>
          <div className="workspace-security-row"><span>محافظت ورود</span><b>فعال</b><small>محدودسازی درخواست‌های ناموفق</small></div>
          <div className="workspace-toolbar"><button onClick={() => action.mutate('refresh-ssl')}>بررسی گواهی SSL</button><button onClick={() => action.mutate('scan-security')}>اسکن امنیتی</button></div>
        </section>}

        {active === 'backups' && <section className="workspace-panel">
          <h2>نسخه‌های پشتیبان</h2><p>نقاط بازیابی و زمان ایجاد نسخه‌ها</p>
          <button onClick={() => action.mutate('create-backup')} disabled={action.isPending}>ایجاد نسخه پشتیبان جدید</button>
          <div className="workspace-file-list workspace-backup-list">
            {backups.map((backup, index) => <div key={String(backup.id ?? index)}><span>▣ {text(backup.label, 'نسخه پشتیبان')}</span><small>{backup.createdAt ? new Date(String(backup.createdAt)).toLocaleString('fa-IR') : '—'} · {text(backup.sizeMb, '64')} MB</small></div>)}
            {!backups.length && <div>هنوز نسخه پشتیبانی ایجاد نشده است.</div>}
          </div>
        </section>}

        {active === 'metrics' && <section className="workspace-panel">
          <h2>مصرف منابع</h2>
          <div className="workspace-meter"><div><span>CPU</span><b>18%</b></div><progress value="18" max="100" /></div>
          <div className="workspace-meter"><div><span>RAM</span><b>{memoryPercent}%</b></div><progress value={memoryPercent} max="100" /></div>
          <div className="workspace-meter"><div><span>فضای دیسک</span><b>{diskPercent}%</b></div><progress value={diskPercent} max="100" /></div>
          <div className="workspace-meter"><div><span>پهنای باند ماهانه</span><b>12%</b></div><progress value="12" max="100" /></div>
          <p className="muted">منابع پلن: {formatBytes(storageMb)} فضا، {formatBytes(memoryMb)} حافظه و {text(resources.cpuCores, '1')} هسته پردازشی.</p>
        </section>}

        {active === 'cron' && <section className="workspace-panel">
          <h2>وظایف زمان‌بندی‌شده</h2><p>فهرست وظایف خودکار سرویس</p>
          <div className="table-wrap"><table><thead><tr><th>دستور</th><th>زمان‌بندی</th><th>وضعیت</th></tr></thead><tbody>
            {cronJobs.map((job, i) => <tr key={String(job.id ?? i)}><td dir="ltr">{text(job.command)}</td><td dir="ltr">{text(job.schedule)}</td><td>فعال</td></tr>)}
            {!cronJobs.length && <tr><td colSpan={3}>وظیفه زمان‌بندی‌شده‌ای ثبت نشده است.</td></tr>}
          </tbody></table></div>
          <p className="muted">برای اضافه‌کردن وظیفه جدید، از بخش پشتیبانی درخواست ثبت کن.</p>
        </section>}

        {active === 'terminal' && <section className="workspace-panel terminal-panel">
          <div className="terminal-heading"><div><h2>{isVps ? 'Linux Server Terminal' : 'Application Terminal'}</h2><small dir="ltr">{service.hostname} · {isVps ? 'restricted administrator environment' : 'application command environment'}</small></div><span>● آماده</span></div>
          <div className="terminal-output" aria-live="polite">
            <div>ElemenHost Linux Environment [Kernel 6.8.0]</div>
            <div>{terminalHelp}</div>
            {history.map((line, index) => <div key={index}><p><i>$</i> {line.command}</p><pre>{line.output}</pre></div>)}
          </div>
          <form className="terminal-input" onSubmit={runCommand}><span>$</span><input aria-label="دستور ترمینال" autoComplete="off" value={command} onChange={(event) => setCommand(event.target.value)} placeholder="help" /><button disabled={terminalMutation.isPending}>اجرا</button></form>
          {terminalMutation.isError && <p className="form-error">{getErrorMessage(terminalMutation.error)}</p>}
        </section>}

        {action.isError && <p className="form-error">{getErrorMessage(action.error)}</p>}
        {action.isSuccess && <p className="form-success">{action.data.message}</p>}
      </section>
    </main>
  );
}

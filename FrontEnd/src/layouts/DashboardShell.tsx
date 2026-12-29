import { NavLink, Outlet } from 'react-router-dom';
import './dashboard-shell.css';

export interface DashboardLink {
  to: string;
  label: string;
  end?: boolean;
}

export function DashboardShell({
  title,
  links,
}: {
  title: string;
  links: DashboardLink[];
}) {
  const isWhm = title.startsWith('WHM');
  return (
    <div className={isWhm ? 'dashboard-layout dashboard-whm' : 'dashboard-layout dashboard-cpanel'}>
      <aside className="dashboard-sidebar">
        <div className="panel-brand">
          <span className="panel-brand-mark">{isWhm ? 'W' : 'cP'}</span>
          <div><strong>{isWhm ? 'ElemenHost WHM' : 'ElemenHost cPanel'}</strong><small>{isWhm ? 'SERVER ADMINISTRATION' : 'HOSTING CONTROL PANEL'}</small></div>
        </div>
        <div className="panel-account-chip"><span className="panel-account-dot" /><div><strong>{isWhm ? 'Administrator' : 'My Hosting Account'}</strong><small>{isWhm ? 'Root-level control center' : 'Services and websites'}</small></div></div>
        <h2 className="panel-nav-title">{isWhm ? 'مدیریت سرور و شرکت' : 'مدیریت میزبانی'}</h2>
        <nav aria-label="ناوبری پنل">
          {links.map((link, index) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              <span className="panel-nav-index">{String(index + 1).padStart(2, '0')}</span>
              {link.label}
            </NavLink>
          ))}
        </nav>
        <div className="panel-sidebar-footer"><span className="panel-status-dot" /> All systems operational</div>
      </aside>
      <section className="dashboard-content">
        <header className="panel-topbar"><div><span className="panel-breadcrumb">ElemenHost / {isWhm ? 'WHM' : 'cPanel'}</span><strong>{title}</strong></div><div className="panel-topbar-meta"><span className="panel-live-dot" /> System online <span className="panel-version">v1.0</span></div></header>
        <div className="panel-page-content"><Outlet /></div>
      </section>
    </div>
  );
}

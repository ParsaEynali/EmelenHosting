import { NavLink, Outlet } from 'react-router-dom';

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
  return (
    <div className="container dashboard-layout">
      <aside className="dashboard-sidebar">
        <h2>{title}</h2>
        <nav aria-label="ناوبری پنل">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} end={link.end}>
              {link.label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <section className="dashboard-content">
        <Outlet />
      </section>
    </div>
  );
}

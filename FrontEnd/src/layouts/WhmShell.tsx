import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../services/api';
import './control-panels.css';

const groups = [
  { title: 'Server Configuration', items: [{ to: '/admin/settings', label: 'Basic WHM Setup', icon: '⚙' }, { to: '/admin/services', label: 'Service Configuration', icon: '◉' }] },
  { title: 'Account Functions', items: [{ to: '/admin/users', label: 'List Accounts', icon: '▤' }, { to: '/admin/bots', label: 'Customer World', icon: '◈' }] },
  { title: 'Packages', items: [{ to: '/admin/plans', label: 'Edit Packages', icon: '▧' }, { to: '/admin/products', label: 'Product Catalog', icon: '□' }] },
  { title: 'Billing & Orders', items: [{ to: '/admin/orders', label: 'List Orders', icon: '▣' }] },
  { title: 'Support', items: [{ to: '/admin/tickets', label: 'Support Center', icon: '✉' }, { to: '/admin/articles', label: 'Knowledge Base', icon: '▤' }] },
];
const shortcuts = [{ to: '/admin/users', label: 'Manage Accounts', icon: '▤' }, { to: '/admin/plans', label: 'Manage Packages', icon: '▧' }, { to: '/admin/services', label: 'Service Status', icon: '◉' }, { to: '/admin/bots', label: 'Customer World', icon: '◈' }, { to: '/admin/orders', label: 'Orders', icon: '▣' }, { to: '/admin/tickets', label: 'Support Tickets', icon: '✉' }];

export function WhmShell() {
  const [search, setSearch] = useState('');
  const [expanded, setExpanded] = useState(groups.map((group) => group.title));
  const location = useLocation();
  const statsQuery = useQuery({ queryKey: ['whm-overview'], queryFn: async () => (await api.get<{ stats: Record<string, string> }>('/admin/stats')).data, refetchInterval: 30000 });
  const stats = statsQuery.data?.stats;
  const filtered = useMemo(() => groups.map((group) => ({ ...group, items: group.items.filter((item) => (group.title + ' ' + item.label).toLowerCase().includes(search.toLowerCase())) })).filter((group) => group.items.length), [search]);
  const toggle = (title: string) => setExpanded((old) => old.includes(title) ? old.filter((item) => item !== title) : [...old, title]);
  return <div className="whm-frame" dir="ltr">
    <aside className="whm-sidebar">
      <div className="whm-brand"><span className="whm-brand-mark">WHM</span><div><strong>WebHost Manager</strong><small>ELEMENHOST · ROOT</small></div></div>
      <div className="whm-server-badge"><i /><span><b>Primary Hosting Server</b><small>server-01 · Administrator</small></span></div>
      <label className="whm-search-label">Find a function</label><input className="whm-side-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search WHM..." aria-label="Search WHM functions" />
      <div className="whm-nav-tools"><button onClick={() => setExpanded(groups.map((g) => g.title))}>Expand</button><button onClick={() => setExpanded([])}>Collapse</button></div>
      <nav className="whm-tree" aria-label="WHM navigation"><NavLink to="/admin" end className={({isActive}) => 'whm-home-link'+(isActive?' active':'')}><span>⌂</span> Dashboard</NavLink>
        {filtered.map((group) => <section className="whm-nav-group" key={group.title}><button className="whm-nav-group-title" onClick={() => toggle(group.title)} aria-expanded={expanded.includes(group.title)}><span>{expanded.includes(group.title)?'▾':'▸'}</span>{group.title}</button>{expanded.includes(group.title) && <div className="whm-nav-children">{group.items.map((item) => <NavLink key={item.label} to={item.to} className={({isActive}) => 'whm-nav-item'+(isActive && location.pathname !== '/admin'?' active':'')}><span>{item.icon}</span>{item.label}</NavLink>)}</div>}</section>)}
      </nav><div className="whm-sidebar-bottom"><i /> WHM services available</div>
    </aside>
    <main className="whm-main">
      <header className="whm-topbar"><div className="whm-topbar-left"><b>WHM</b><span>/</span><span>{location.pathname === '/admin' ? 'Home' : location.pathname.split('/').pop()?.replaceAll('-', ' ')}</span></div><div className="whm-topbar-right"><div className="whm-load"><small>Server Load</small><b>0.42</b><span>0.38 · 0.31</span></div><button aria-label="Notifications">♢</button><button className="whm-user-menu">Administrator ▾</button></div></header>
      <div className="whm-workspace">{location.pathname === '/admin' ? <section className="whm-home">
        <div className="whm-page-title"><div><div className="whm-overline">WEBHOST MANAGER / HOME</div><h1>Server Administration</h1><p>Manage hosting infrastructure, accounts, packages and customer operations.</p></div><span className="whm-version">WHM-inspired control center</span></div>
        <div className="whm-notice"><b>Important next steps</b><span>Review server configuration, define hosting packages and monitor customer activity.</span><NavLink to="/admin/settings">Review settings →</NavLink></div>
        <div className="whm-home-columns"><div><div className="whm-section-heading"><h2>Frequently Used</h2><span>Quick access</span></div><div className="whm-shortcut-grid">{shortcuts.map((item) => <NavLink to={item.to} key={item.label} className="whm-shortcut"><span>{item.icon}</span><b>{item.label}</b><i>›</i></NavLink>)}</div>
          <div className="whm-section-heading"><h2>Account & Customer Operations</h2><span>Application data</span></div><div className="whm-stat-grid">{[['Hosting accounts',stats?.users,'/admin/users','View accounts'],['Hosting products',stats?.products,'/admin/products','Manage products'],['Orders',stats?.orders,'/admin/orders','View orders'],['Open tickets',stats?.openTickets,'/admin/tickets','Support center']].map(([label,value,to,action]) => <div key={label}><small>{label}</small><strong>{value ?? '—'}</strong><NavLink to={String(to)}>{action}</NavLink></div>)}</div>
        </div><aside className="whm-home-aside"><div className="whm-side-panel"><h3>Server Information</h3><dl><div><dt>Hostname</dt><dd>server-01.elemenhost.local</dd></div><div><dt>WHM Account</dt><dd>root</dd></div><div><dt>Operating mode</dt><dd>Hosting simulator</dd></div><div><dt>Control panel</dt><dd>ElemenHost WHM</dd></div></dl></div><div className="whm-side-panel"><h3>Application Health</h3>{['Web services','Database layer','Customer world'].map((name) => <div className="whm-health-row" key={name}><span><i />{name}</span><b>Available</b></div>)}<small className="whm-panel-note">Application indicators, not host-machine telemetry.</small></div><div className="whm-side-panel"><h3>Documentation</h3><p>Help for account management, packages and service operations.</p><NavLink to="/admin/articles">Open knowledge base →</NavLink></div></aside></div>
      </section> : <Outlet />}</div>
      <footer className="whm-footer">WebHost Manager · ElemenHost control plane <span>Documentation · Support · Version 1.0</span></footer>
    </main>
  </div>;
}

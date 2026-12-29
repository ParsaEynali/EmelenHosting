import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '../hooks/useAuth';
import { api } from '../services/api';
import './control-panels.css';

const groups = [
 {title:'Domains',description:'Manage websites and domain services.',tools:[['Domains & Websites','View your hosting services','◎','/account/services'],['Site Configuration','Review active hosting plans','⌘','/account/services']]},
 {title:'Files',description:'Website files and backup services.',tools:[['File Manager','Hosting file access','▤','/account/services'],['Backup','Review service options','◫','/account/services']]},
 {title:'Databases',description:'Database services associated with your hosting.',tools:[['My Databases','View provisioned services','▦','/account/services'],['Database Access','Account and service details','⌘','/account/services']]},
 {title:'Email',description:'Account contact details and correspondence.',tools:[['Contact Information','Manage your account profile','✉','/account/profile'],['Support Messages','Contact the hosting team','☏','/account/tickets']]},
 {title:'Security',description:'Protect your account and manage access.',tools:[['Account Security','Password and account settings','◇','/account/settings'],['Profile & Access','Personal account information','♙','/account/profile']]},
 {title:'Billing',description:'Orders, renewals and account activity.',tools:[['My Orders','View purchases and renewals','▣','/account/orders'],['Support Tickets','Track your requests','▧','/account/tickets']]},
];
const menu=[['/account/dashboard','Tools','▦'],['/account/services','Services','◎'],['/account/orders','Orders','▣'],['/account/tickets','Support','✉'],['/account/profile','Profile','♙']];

export function CpanelShell(){
 const [search,setSearch]=useState('');const location=useLocation();const {user}=useAuth();
 const overview=useQuery({queryKey:['cpanel-overview'],queryFn:async()=>(await api.get<{stats:Record<string,string>}>('/account/dashboard')).data});
 const stats=overview.data?.stats;const home=location.pathname==='/account'||location.pathname==='/account/dashboard';
 const filtered=useMemo(()=>groups.map(g=>({...g,tools:g.tools.filter(t=>(g.title+' '+t[0]+' '+t[1]).toLowerCase().includes(search.toLowerCase()))})).filter(g=>g.tools.length),[search]);
 return <div className="cpanel-frame" dir="ltr">
  <header className="cpanel-topbar"><NavLink to="/account/dashboard" className="cpanel-wordmark"><span>cP</span><b>ElemenHost</b></NavLink><div className="cpanel-top-search"><span>⌕</span><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search Tools (/)" aria-label="Search cPanel tools"/></div><div className="cpanel-top-actions"><button aria-label="Notifications">♢</button><button className="cpanel-account-button">♙ <span>{user?.fullName??'My Account'}</span>⌄</button></div></header>
  <div className="cpanel-body"><aside className="cpanel-main-menu"><div className="cpanel-menu-caption">MAIN MENU</div>{menu.map(([to,label,icon])=><NavLink key={to} to={to} className={({isActive})=>'cpanel-menu-item'+(isActive?' active':'')}><span>{icon}</span>{label}</NavLink>)}<div className="cpanel-menu-bottom"><i/> Account active</div></aside>
   <main className="cpanel-content">{home?<><div className="cpanel-page-head"><div><div className="cpanel-breadcrumb">cPanel / Tools</div><h1>Tools</h1><p>Everything you need to manage your hosting account.</p></div><div className="cpanel-user-chip"><span>♙</span><div><b>{user?.fullName??'Hosting Account'}</b><small>Personal hosting account</small></div></div></div>
    <div className="cpanel-summary-strip">{[['Orders',stats?.orders,'/account/orders','View orders'],['Hosting services',stats?.services,'/account/services','Manage services'],['Support tickets',stats?.tickets,'/account/tickets','View tickets'],['Notifications',stats?.unreadNotifications,'/account/settings','Account settings']].map(([label,value,to,action])=><div key={label}><small>{label}</small><strong>{value??'—'}</strong><NavLink to={String(to)}>{action}</NavLink></div>)}</div>
    <div className="cpanel-tools-layout"><div className="cpanel-tool-groups">{filtered.map(group=><section className="cpanel-tool-group" key={group.title}><div className="cpanel-group-head"><h2>{group.title}</h2><p>{group.description}</p></div><div className="cpanel-tool-grid">{group.tools.map(([label,detail,icon,to])=><NavLink className="cpanel-tool" to={to} key={label}><span className="cpanel-tool-icon">{icon}</span><span><b>{label}</b><small>{detail}</small></span><i>›</i></NavLink>)}</div></section>)}{filtered.length===0&&<p className="cpanel-no-results">No tools match “{search}”.</p>}</div>
     <aside className="cpanel-info-column"><section className="cpanel-info-card"><h3>General Information</h3><dl><div><dt>Current User</dt><dd>{user?.fullName??'—'}</dd></div><div><dt>Primary Domain</dt><dd>elemenhost.local</dd></div><div><dt>Account Type</dt><dd>Shared Hosting</dd></div><div><dt>Interface</dt><dd>Jupiter-inspired</dd></div></dl></section><section className="cpanel-info-card"><h3>Statistics</h3><div className="cpanel-usage"><div><span>Hosting services</span><b>{stats?.services??'—'}</b></div><div className="cpanel-usage-track"><i style={{width:'35%'}}/></div></div><div className="cpanel-usage"><div><span>Support tickets</span><b>{stats?.tickets??'—'}</b></div><div className="cpanel-usage-track"><i style={{width:'18%'}}/></div></div><small className="cpanel-disclaimer">Usage meters are illustrative until resource quotas are connected.</small></section><section className="cpanel-info-card"><h3>Need help?</h3><p>Our support team can help with your hosting account.</p><NavLink to="/account/tickets">Open a support ticket →</NavLink></section></aside>
    </div></>:<><div className="cpanel-inner-heading"><div className="cpanel-breadcrumb">cPanel / {location.pathname.split('/').pop()}</div><h1>{menu.find(item=>item[0]===location.pathname)?.[1]??'Account Management'}</h1></div><Outlet/></>}</main>
  </div><footer className="cpanel-footer"><span>ElemenHost cPanel-style interface</span><span>Documentation · Privacy · Support</span></footer>
 </div>;
}

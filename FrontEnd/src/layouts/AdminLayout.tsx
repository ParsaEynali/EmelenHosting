import { DashboardShell } from './DashboardShell';

const links = [
  { to: '/admin', label: 'داشبورد مدیریت', end: true },
  { to: '/admin/bots', label: 'مشتری‌های هوشمند' },
  { to: '/admin/users', label: 'مدیریت کاربران' },
  { to: '/admin/products', label: 'مدیریت محصولات' },
  { to: '/admin/plans', label: 'مدیریت پلن‌ها' },
  { to: '/admin/orders', label: 'مدیریت سفارش‌ها' },
  { to: '/admin/services', label: 'مدیریت سرویس‌ها' },
  { to: '/admin/articles', label: 'مدیریت مقالات' },
  { to: '/admin/tickets', label: 'مدیریت تیکت‌ها' },
  { to: '/admin/settings', label: 'تنظیمات سایت' },
];

export function AdminLayout() {
  return <DashboardShell title="WHM | Server Administration" links={links} />;
}

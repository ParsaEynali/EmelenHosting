import { DashboardShell } from './DashboardShell';

const links = [
  { to: '/account/dashboard', label: 'داشبورد' },
  { to: '/account/profile', label: 'پروفایل کاربری' },
  { to: '/account/orders', label: 'سفارش‌های من' },
  { to: '/account/services', label: 'سرویس‌های من' },
  { to: '/account/tickets', label: 'تیکت‌های پشتیبانی' },
  { to: '/account/settings', label: 'تنظیمات حساب' },
];

export function AccountLayout() {
  return <DashboardShell title="cPanel | User Dashboard" links={links} />;
}

import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { Seo } from '../../components/Seo';
import { useAuth } from '../../hooks/useAuth';
import { api } from '../../services/api';
import type { Order, HostingService } from '../../types';
import { formatDate, formatNumber } from '../../utils/format';

export default function DashboardPage() {
  const { user } = useAuth();
  const { data: dashboard } = useQuery({
    queryKey: ['dashboard'],
    queryFn: async () =>
      (await api.get<{ stats: Record<string, string> }>('/account/dashboard'))
        .data,
  });
  const { data: orders } = useQuery({
    queryKey: ['orders'],
    queryFn: async () =>
      (await api.get<{ orders: Order[] }>('/account/orders/mine')).data,
  });
  const { data: services } = useQuery({
    queryKey: ['services'],
    queryFn: async () =>
      (await api.get<{ services: HostingService[] }>('/account/services/mine'))
        .data,
  });
  const stats = dashboard?.stats;

  return (
    <div>
      <Seo
        title="داشبورد کاربری"
        description="مدیریت سفارش‌ها و سرویس‌های ElemenHost."
        path="/account/dashboard"
      />
      <div className="page-heading">
        <div>
          <span className="eyebrow">پنل کاربری</span>
          <h1>سلام، {user?.fullName}</h1>
          <p>وضعیت سفارش‌ها و سرویس‌های شما در یک نگاه.</p>
        </div>
        <Link className="button" to="/products">
          سفارش سرویس جدید
        </Link>
      </div>
      <div className="stats-grid">
        <div className="card stat-card">
          <strong>{formatNumber(stats?.orders ?? '0')}</strong>
          <span>سفارش</span>
        </div>
        <div className="card stat-card">
          <strong>{formatNumber(stats?.services ?? '0')}</strong>
          <span>سرویس</span>
        </div>
        <div className="card stat-card">
          <strong>{formatNumber(stats?.tickets ?? '0')}</strong>
          <span>تیکت</span>
        </div>
        <div className="card stat-card">
          <strong>{formatNumber(stats?.unreadNotifications ?? '0')}</strong>
          <span>اعلان خوانده‌نشده</span>
        </div>
      </div>
      <div className="card content-card">
        <div className="section-heading inline">
          <h2>سفارش‌های اخیر</h2>
          <Link to="/account/orders">همه سفارش‌ها</Link>
        </div>
        {orders?.orders.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>سرویس</th>
                  <th>پلن</th>
                  <th>وضعیت</th>
                  <th>تاریخ</th>
                </tr>
              </thead>
              <tbody>
                {orders.orders.slice(0, 5).map((order) => (
                  <tr key={order.id}>
                    <td>{order.productName}</td>
                    <td>{order.planName}</td>
                    <td>
                      <StatusBadge status={order.status} />
                    </td>
                    <td>{formatDate(order.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">هنوز سفارشی ثبت نکرده‌اید.</p>
        )}
      </div>
      <div className="card content-card">
        <h2>سرویس‌های فعال</h2>
        {services?.services.filter((service) => service.status === 'ACTIVE')
          .length ? (
          <ul className="simple-list">
            {services.services
              .filter((service) => service.status === 'ACTIVE')
              .map((service) => (
                <li key={service.id}>
                  <strong>
                    {service.productName} — {service.planName}
                  </strong>
                  <StatusBadge status={service.status} />
                </li>
              ))}
          </ul>
        ) : (
          <p className="empty-state">سرویس فعالی ندارید.</p>
        )}
      </div>
    </div>
  );
}

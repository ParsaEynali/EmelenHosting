import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Seo } from '../../components/Seo';
import { api } from '../../services/api';
import { formatNumber, formatPrice } from '../../utils/format';

export default function AdminDashboardPage() {
  const { data } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: async () =>
      (await api.get<{ stats: Record<string, string> }>('/admin/stats')).data,
  });
  const stats = data?.stats;
  return (
    <div>
      <Seo
        title="داشبورد مدیریت"
        description="آمار مدیریت ElemenHost."
        path="/admin"
      />
      <div className="page-heading">
        <div>
          <span className="eyebrow">پنل مدیریت</span>
          <h1>نمای کلی سایت</h1>
          <p>آمار کاربران، محصولات، سفارش‌ها و تیکت‌ها.</p>
        </div>
      </div>
      <div className="stats-grid">
        <div className="card stat-card">
          <strong>{formatNumber(stats?.users ?? '0')}</strong>
          <span>کاربر</span>
        </div>
        <div className="card stat-card">
          <strong>{formatNumber(stats?.products ?? '0')}</strong>
          <span>محصول</span>
        </div>
        <div className="card stat-card">
          <strong>{formatNumber(stats?.orders ?? '0')}</strong>
          <span>سفارش</span>
        </div>
        <div className="card stat-card">
          <strong>{formatNumber(stats?.openTickets ?? '0')}</strong>
          <span>تیکت باز</span>
        </div>
      </div>
      <div className="card content-card">
        <h2>درآمد ثبت‌شده</h2>
        <p className="lead">{formatPrice(stats?.revenue ?? '0')}</p>
        <p className="muted">
          مبلغ سفارش‌های فعال و تکمیل‌شده؛ مقادیر صفر تا تنظیم قیمت واقعی محسوب
          می‌شوند.
        </p>
        <Link className="button button-secondary" to="/admin/plans">
          مدیریت قیمت پلن‌ها
        </Link>
      </div>
    </div>
  );
}

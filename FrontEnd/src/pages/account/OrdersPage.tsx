import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Order } from '../../types';
import { formatDate, formatPrice } from '../../utils/format';

export default function OrdersPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['orders'],
    queryFn: async () =>
      (await api.get<{ orders: Order[] }>('/account/orders/mine')).data,
  });
  return (
    <div>
      <Seo
        title="سفارش‌های من"
        description="مشاهده سفارش‌های سرویس ElemenHost."
        path="/account/orders"
      />
      <div className="page-heading">
        <div>
          <h1>سفارش‌های من</h1>
          <p>وضعیت و مبلغ سفارش‌های ثبت‌شده.</p>
        </div>
        <Link className="button" to="/products">
          سفارش جدید
        </Link>
      </div>
      {isLoading && <p>در حال دریافت سفارش‌ها...</p>}
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      {data?.orders.length ? (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>سرویس</th>
                <th>پلن</th>
                <th>مبلغ</th>
                <th>وضعیت</th>
                <th>تاریخ</th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((order) => (
                <tr key={order.id}>
                  <td>{order.productName}</td>
                  <td>{order.planName}</td>
                  <td>{formatPrice(order.total, order.currency)}</td>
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
        <div className="card empty-state">
          <p>سفارشی ثبت نشده است.</p>
          <Link to="/products">مشاهده محصولات</Link>
        </div>
      )}
    </div>
  );
}

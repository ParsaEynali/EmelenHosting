import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusBadge } from '../../components/StatusBadge';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Order } from '../../types';
import { formatDate, formatPrice } from '../../utils/format';

const statuses = ['PENDING', 'PAID', 'ACTIVE', 'CANCELLED', 'COMPLETED'];

export default function AdminOrdersPage() {
  const queryClient = useQueryClient();
  const { data, error } = useQuery({
    queryKey: ['admin-orders'],
    queryFn: async () =>
      (await api.get<{ orders: Order[] }>('/admin/orders')).data,
  });
  const update = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: Order['status'];
    }) => api.patch(`/admin/orders/${id}/status`, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-orders'] });
      void queryClient.invalidateQueries({ queryKey: ['orders'] });
      void queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
  return (
    <div>
      <Seo
        title="مدیریت سفارش‌ها"
        description="مدیریت وضعیت سفارش‌های ElemenHost."
        path="/admin/orders"
      />
      <div className="page-heading">
        <div>
          <h1>مدیریت سفارش‌ها</h1>
          <p>با فعال کردن سفارش، سرویس مربوطه ساخته و فعال می‌شود.</p>
        </div>
      </div>
      {update.isError && (
        <p className="form-error">{getErrorMessage(update.error)}</p>
      )}
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>کاربر</th>
              <th>سرویس و پلن</th>
              <th>مبلغ</th>
              <th>وضعیت</th>
              <th>تاریخ</th>
              <th>تغییر وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {data?.orders.map((order) => (
              <tr key={order.id}>
                <td>
                  <strong>{order.userName}</strong>
                  <small>{order.userEmail}</small>
                </td>
                <td>
                  {order.productName} — {order.planName}
                </td>
                <td>{formatPrice(order.total, order.currency)}</td>
                <td>
                  <StatusBadge status={order.status} />
                </td>
                <td>{formatDate(order.createdAt)}</td>
                <td>
                  <select
                    value={order.status}
                    onChange={(event) =>
                      void update
                        .mutateAsync({
                          id: order.id,
                          status: event.target.value as Order['status'],
                        })
                        .catch(() => undefined)
                    }
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

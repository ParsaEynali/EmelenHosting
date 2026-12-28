import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { StatusBadge } from '../../components/StatusBadge';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { HostingService } from '../../types';
import { formatDate } from '../../utils/format';

const statuses = ['PENDING', 'ACTIVE', 'SUSPENDED', 'CANCELLED'];

export default function AdminServicesPage() {
  const queryClient = useQueryClient();
  const { data, error } = useQuery({
    queryKey: ['admin-services'],
    queryFn: async () =>
      (await api.get<{ services: HostingService[] }>('/admin/services')).data,
  });
  const update = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: HostingService['status'];
    }) => api.patch(`/admin/services/${id}/status`, { status }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-services'] });
      void queryClient.invalidateQueries({ queryKey: ['services'] });
    },
  });
  return (
    <div>
      <Seo
        title="مدیریت سرویس‌ها"
        description="مدیریت سرویس‌های کاربران ElemenHost."
        path="/admin/services"
      />
      <div className="page-heading">
        <div>
          <h1>مدیریت سرویس‌ها</h1>
          <p>وضعیت سرویس‌های ساخته‌شده را کنترل کنید.</p>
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
              <th>سرویس</th>
              <th>دامنه</th>
              <th>وضعیت</th>
              <th>تاریخ</th>
              <th>تغییر وضعیت</th>
            </tr>
          </thead>
          <tbody>
            {data?.services.map((service) => (
              <tr key={service.id}>
                <td>
                  <strong>{service.userName}</strong>
                  <small>{service.userEmail}</small>
                </td>
                <td>
                  {service.productName} — {service.planName}
                </td>
                <td>{service.domain ?? '—'}</td>
                <td>
                  <StatusBadge status={service.status} />
                </td>
                <td>{formatDate(service.createdAt)}</td>
                <td>
                  <select
                    value={service.status}
                    onChange={(event) =>
                      void update
                        .mutateAsync({
                          id: service.id,
                          status: event.target
                            .value as HostingService['status'],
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

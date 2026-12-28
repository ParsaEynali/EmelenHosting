import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Ticket } from '../../types';
import { formatDate } from '../../utils/format';

const statuses = ['OPEN', 'ANSWERED', 'CLOSED'];

export default function AdminTicketsPage() {
  const queryClient = useQueryClient();
  const { data, error } = useQuery({
    queryKey: ['admin-tickets'],
    queryFn: async () =>
      (await api.get<{ tickets: Ticket[] }>('/admin/tickets')).data,
  });
  const update = useMutation({
    mutationFn: async ({
      id,
      status,
    }: {
      id: string;
      status: Ticket['status'];
    }) => api.patch(`/admin/tickets/${id}/status`, { status }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin-tickets'] }),
  });
  return (
    <div>
      <Seo
        title="مدیریت تیکت‌ها"
        description="پاسخ و مدیریت تیکت‌های پشتیبانی."
        path="/admin/tickets"
      />
      <div className="page-heading">
        <div>
          <h1>مدیریت تیکت‌ها</h1>
          <p>تیکت‌ها را مشاهده، پاسخ و وضعیت آن‌ها را به‌روزرسانی کنید.</p>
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
              <th>موضوع</th>
              <th>اولویت</th>
              <th>وضعیت</th>
              <th>به‌روزرسانی</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {data?.tickets.map((ticket) => (
              <tr key={ticket.id}>
                <td>
                  <strong>{ticket.userName}</strong>
                  <small>{ticket.userEmail}</small>
                </td>
                <td>
                  <Link to={`/account/tickets/${ticket.id}`}>
                    {ticket.subject}
                  </Link>
                </td>
                <td>
                  <StatusBadge status={ticket.priority} />
                </td>
                <td>
                  <StatusBadge status={ticket.status} />
                </td>
                <td>{formatDate(ticket.updatedAt)}</td>
                <td>
                  <select
                    value={ticket.status}
                    onChange={(event) =>
                      void update
                        .mutateAsync({
                          id: ticket.id,
                          status: event.target.value as Ticket['status'],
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

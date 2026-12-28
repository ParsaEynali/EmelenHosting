import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Ticket } from '../../types';
import { formatDate } from '../../utils/format';

export default function TicketsPage() {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    subject: '',
    priority: 'NORMAL',
    message: '',
  });
  const { data, isLoading, error } = useQuery({
    queryKey: ['tickets'],
    queryFn: async () =>
      (await api.get<{ tickets: Ticket[] }>('/account/tickets/mine')).data,
  });
  const createTicket = useMutation({
    mutationFn: async () => api.post('/account/tickets', values),
    onSuccess: () => {
      setValues({ subject: '', priority: 'NORMAL', message: '' });
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    void createTicket.mutateAsync().catch(() => undefined);
  }

  return (
    <div>
      <Seo
        title="تیکت‌های پشتیبانی"
        description="ثبت و پیگیری تیکت‌های پشتیبانی ElemenHost."
        path="/account/tickets"
      />
      <div className="page-heading">
        <div>
          <h1>تیکت‌های پشتیبانی</h1>
          <p>درخواست‌ها و پیام‌های پشتیبانی خود را پیگیری کنید.</p>
        </div>
      </div>
      <form className="card form-card" onSubmit={submit}>
        <h2>تیکت جدید</h2>
        {createTicket.isError && (
          <p className="form-error">{getErrorMessage(createTicket.error)}</p>
        )}
        {createTicket.isSuccess && (
          <p className="form-success">تیکت شما ثبت شد.</p>
        )}
        <label className="field">
          <span>موضوع</span>
          <input
            value={values.subject}
            onChange={(event) =>
              setValues({ ...values, subject: event.target.value })
            }
          />
        </label>
        <label className="field">
          <span>اولویت</span>
          <select
            value={values.priority}
            onChange={(event) =>
              setValues({ ...values, priority: event.target.value })
            }
          >
            <option value="LOW">کم</option>
            <option value="NORMAL">عادی</option>
            <option value="HIGH">زیاد</option>
          </select>
        </label>
        <label className="field">
          <span>شرح درخواست</span>
          <textarea
            rows={5}
            value={values.message}
            onChange={(event) =>
              setValues({ ...values, message: event.target.value })
            }
          />
        </label>
        <button
          className="button"
          type="submit"
          disabled={createTicket.isPending}
        >
          ثبت تیکت
        </button>
      </form>
      {isLoading && <p>در حال دریافت تیکت‌ها...</p>}
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="card content-card">
        <h2>تیکت‌های قبلی</h2>
        {data?.tickets.length ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>موضوع</th>
                  <th>وضعیت</th>
                  <th>پیام‌ها</th>
                  <th>به‌روزرسانی</th>
                </tr>
              </thead>
              <tbody>
                {data.tickets.map((ticket) => (
                  <tr key={ticket.id}>
                    <td>
                      <Link to={`/account/tickets/${ticket.id}`}>
                        {ticket.subject}
                      </Link>
                    </td>
                    <td>
                      <StatusBadge status={ticket.status} />
                    </td>
                    <td>{ticket.messageCount}</td>
                    <td>{formatDate(ticket.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty-state">تیکتی ثبت نشده است.</p>
        )}
      </div>
    </div>
  );
}

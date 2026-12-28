import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Ticket, TicketMessage } from '../../types';
import { formatDate } from '../../utils/format';

export default function TicketDetailPage() {
  const { id = '' } = useParams();
  const queryClient = useQueryClient();
  const [body, setBody] = useState('');
  const { data, isLoading, error } = useQuery({
    queryKey: ['ticket', id],
    queryFn: async () =>
      (
        await api.get<{ ticket: Ticket; messages: TicketMessage[] }>(
          `/account/tickets/${id}`,
        )
      ).data,
    enabled: Boolean(id),
  });
  const reply = useMutation({
    mutationFn: async () =>
      api.post(`/account/tickets/${id}/messages`, { body }),
    onSuccess: () => {
      setBody('');
      void queryClient.invalidateQueries({ queryKey: ['ticket', id] });
      void queryClient.invalidateQueries({ queryKey: ['tickets'] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    void reply.mutateAsync().catch(() => undefined);
  }

  if (isLoading) return <p>در حال دریافت تیکت...</p>;
  if (error || !data)
    return (
      <p className="form-error">
        {error ? getErrorMessage(error) : 'تیکت پیدا نشد'}
      </p>
    );
  return (
    <div>
      <Seo
        title={data.ticket.subject}
        description="مشاهده و پاسخ به تیکت پشتیبانی."
        path={`/account/tickets/${id}`}
      />
      <Link to="/account/tickets" className="text-link">
        ← بازگشت به تیکت‌ها
      </Link>
      <div className="page-heading">
        <div>
          <h1>{data.ticket.subject}</h1>
          <p>
            اولویت: <StatusBadge status={data.ticket.priority} /> وضعیت:{' '}
            <StatusBadge status={data.ticket.status} />
          </p>
        </div>
      </div>
      <div className="message-list">
        {data.messages.map((message) => (
          <article className="card message-card" key={message.id}>
            <div>
              <strong>{message.authorName}</strong>
              <small>{formatDate(message.createdAt)}</small>
            </div>
            <p>{message.body}</p>
          </article>
        ))}
      </div>
      {data.ticket.status !== 'CLOSED' && (
        <form className="card form-card" onSubmit={submit}>
          <h2>پاسخ جدید</h2>
          {reply.isError && (
            <p className="form-error">{getErrorMessage(reply.error)}</p>
          )}
          <label className="field">
            <span>پیام</span>
            <textarea
              rows={5}
              value={body}
              onChange={(event) => setBody(event.target.value)}
            />
          </label>
          <button className="button" type="submit" disabled={reply.isPending}>
            ارسال پاسخ
          </button>
        </form>
      )}
    </div>
  );
}

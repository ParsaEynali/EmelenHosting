import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState, type FormEvent } from 'react';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { ContactMessage } from '../../types';
import { formatDate } from '../../utils/format';

export default function AdminSettingsPage() {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    support_email: '',
    support_phone: '',
    address: '',
  });
  const { data } = useQuery({
    queryKey: ['admin-settings'],
    queryFn: async () =>
      (
        await api.get<{ settings: { key: string; value: string }[] }>(
          '/admin/settings',
        )
      ).data,
  });
  const { data: messagesData } = useQuery({
    queryKey: ['contact-messages'],
    queryFn: async () =>
      (await api.get<{ messages: ContactMessage[] }>('/admin/contact-messages'))
        .data,
  });
  useEffect(() => {
    if (data) {
      setValues({
        support_email:
          data.settings.find((item) => item.key === 'support_email')?.value ??
          '',
        support_phone:
          data.settings.find((item) => item.key === 'support_phone')?.value ??
          '',
        address:
          data.settings.find((item) => item.key === 'address')?.value ?? '',
      });
    }
  }, [data]);
  const save = useMutation({
    mutationFn: async () => api.put('/admin/settings', values),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin-settings'] }),
  });
  const markRead = useMutation({
    mutationFn: async (id: string) =>
      api.patch(`/admin/contact-messages/${id}/read`),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['contact-messages'] }),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    void save.mutateAsync().catch(() => undefined);
  }

  return (
    <div>
      <Seo
        title="تنظیمات سایت"
        description="مدیریت اطلاعات تماس و پیام‌های ElemenHost."
        path="/admin/settings"
      />
      <div className="page-heading">
        <div>
          <h1>تنظیمات سایت</h1>
          <p>اطلاعات تماس واقعی شرکت را اینجا تنظیم کنید.</p>
        </div>
      </div>
      <form className="card form-card" onSubmit={submit}>
        <h2>اطلاعات تماس</h2>
        {save.isError && (
          <p className="form-error">{getErrorMessage(save.error)}</p>
        )}
        {save.isSuccess && <p className="form-success">تنظیمات ذخیره شد.</p>}
        <label className="field">
          <span>ایمیل پشتیبانی</span>
          <input
            type="email"
            dir="ltr"
            value={values.support_email}
            onChange={(event) =>
              setValues({ ...values, support_email: event.target.value })
            }
          />
        </label>
        <label className="field">
          <span>شماره تماس</span>
          <input
            dir="ltr"
            value={values.support_phone}
            onChange={(event) =>
              setValues({ ...values, support_phone: event.target.value })
            }
          />
        </label>
        <label className="field">
          <span>نشانی</span>
          <textarea
            rows={3}
            value={values.address}
            onChange={(event) =>
              setValues({ ...values, address: event.target.value })
            }
          />
        </label>
        <button className="button" type="submit" disabled={save.isPending}>
          ذخیره تنظیمات
        </button>
      </form>
      <div className="card content-card">
        <h2>پیام‌های تماس</h2>
        {messagesData?.messages.length ? (
          messagesData.messages.map((message) => (
            <article className="message-card" key={message.id}>
              <div>
                <strong>{message.name}</strong>
                <small>
                  {message.email} — {formatDate(message.createdAt)}
                </small>
                {!message.isRead && (
                  <button
                    className="text-button"
                    type="button"
                    onClick={() => void markRead.mutateAsync(message.id)}
                  >
                    خوانده شد
                  </button>
                )}
              </div>
              <p>{message.message}</p>
            </article>
          ))
        ) : (
          <p className="empty-state">پیامی ثبت نشده است.</p>
        )}
      </div>
    </div>
  );
}

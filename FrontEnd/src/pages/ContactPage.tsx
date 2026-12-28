import { useMutation, useQuery } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';

const contactSchema = z.object({
  name: z.string().trim().min(2, 'نام را وارد کنید'),
  email: z.string().trim().email('ایمیل معتبر نیست'),
  message: z.string().trim().min(10, 'پیام باید حداقل ۱۰ کاراکتر باشد'),
});

export default function ContactPage() {
  const [searchParams] = useSearchParams();
  const product = searchParams.get('product');
  const [values, setValues] = useState({
    name: '',
    email: '',
    message: product ? `درخواست مشاوره برای سرویس ${product}` : '',
  });
  const [formError, setFormError] = useState('');
  const { data: settingsData } = useQuery({
    queryKey: ['public-settings'],
    queryFn: async () =>
      (await api.get<{ settings: Record<string, string> }>('/settings/public'))
        .data,
  });
  const mutation = useMutation({
    mutationFn: async () =>
      (await api.post<{ message: string }>('/contact', values)).data,
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = contactSchema.safeParse(values);
    if (!result.success) {
      setFormError(result.error.issues[0]?.message ?? 'اطلاعات را بررسی کنید');
      return;
    }
    setFormError('');
    void mutation.mutateAsync();
  }

  return (
    <div className="container section">
      <Seo
        title="تماس با ما"
        description="ارتباط با تیم ElemenHost برای مشاوره خدمات میزبانی."
        path="/contact"
      />
      <div className="contact-grid">
        <div>
          <span className="eyebrow">تماس با ما</span>
          <h1>چطور می‌توانیم کمک کنیم؟</h1>
          <p className="lead">
            برای مشاوره انتخاب پلن یا پیگیری سرویس، پیام خود را ثبت کنید.
          </p>
          <div className="card content-card">
            <h2>اطلاعات تماس</h2>
            <p>
              {settingsData?.settings.support_email ||
                'ایمیل پشتیبانی پس از تأیید شرکت اعلام می‌شود.'}
            </p>
            <p>
              {settingsData?.settings.support_phone ||
                'شماره تماس پس از تأیید شرکت اعلام می‌شود.'}
            </p>
            <p>
              {settingsData?.settings.address ||
                'نشانی شرکت پس از تأیید اعلام می‌شود.'}
            </p>
          </div>
        </div>
        <form className="card form-card" onSubmit={submit}>
          <h2>ارسال پیام</h2>
          {mutation.isSuccess && (
            <p className="form-success">{mutation.data.message}</p>
          )}
          {formError && <p className="form-error">{formError}</p>}
          {mutation.isError && (
            <p className="form-error">{getErrorMessage(mutation.error)}</p>
          )}
          <label className="field">
            <span>نام و نام خانوادگی</span>
            <input
              value={values.name}
              onChange={(event) =>
                setValues({ ...values, name: event.target.value })
              }
              autoComplete="name"
            />
          </label>
          <label className="field">
            <span>ایمیل</span>
            <input
              type="email"
              value={values.email}
              onChange={(event) =>
                setValues({ ...values, email: event.target.value })
              }
              autoComplete="email"
            />
          </label>
          <label className="field">
            <span>پیام</span>
            <textarea
              rows={6}
              value={values.message}
              onChange={(event) =>
                setValues({ ...values, message: event.target.value })
              }
            />
          </label>
          <button
            className="button"
            type="submit"
            disabled={mutation.isPending}
          >
            {mutation.isPending ? 'در حال ارسال...' : 'ارسال پیام'}
          </button>
        </form>
      </div>
    </div>
  );
}

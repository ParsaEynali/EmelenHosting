import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { z } from 'zod';
import { Seo } from '../../components/Seo';
import { useAuth } from '../../hooks/useAuth';
import { api, getErrorMessage } from '../../services/api';
import type { User } from '../../types';

const profileSchema = z.object({
  fullName: z.string().trim().min(2),
  email: z.string().email('ایمیل معتبر نیست'),
});

export default function ProfilePage() {
  const { user, updateUser } = useAuth();
  const [values, setValues] = useState({
    fullName: user?.fullName ?? '',
    email: user?.email ?? '',
  });
  const [formError, setFormError] = useState('');
  const mutation = useMutation({
    mutationFn: async () =>
      (await api.patch<{ user: User }>('/auth/profile', values)).data,
    onSuccess: (data) => updateUser(data.user),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = profileSchema.safeParse(values);
    if (!result.success) {
      setFormError(result.error.issues[0]?.message ?? 'اطلاعات را بررسی کنید');
      return;
    }
    setFormError('');
    void mutation.mutateAsync().catch(() => undefined);
  }

  return (
    <div>
      <Seo
        title="پروفایل کاربری"
        description="به‌روزرسانی اطلاعات حساب کاربری."
        path="/account/profile"
      />
      <div className="page-heading">
        <div>
          <h1>پروفایل کاربری</h1>
          <p>نام و ایمیل حساب خود را به‌روزرسانی کنید.</p>
        </div>
      </div>
      <form className="card form-card" onSubmit={submit}>
        {formError && <p className="form-error">{formError}</p>}
        {mutation.isSuccess && (
          <p className="form-success">اطلاعات پروفایل به‌روزرسانی شد.</p>
        )}
        {mutation.isError && (
          <p className="form-error">{getErrorMessage(mutation.error)}</p>
        )}
        <label className="field">
          <span>نام و نام خانوادگی</span>
          <input
            value={values.fullName}
            onChange={(event) =>
              setValues({ ...values, fullName: event.target.value })
            }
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
          />
        </label>
        <button className="button" type="submit" disabled={mutation.isPending}>
          ذخیره تغییرات
        </button>
      </form>
    </div>
  );
}

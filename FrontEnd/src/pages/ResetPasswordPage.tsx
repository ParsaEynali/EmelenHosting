import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') ?? '';
  const [password, setPassword] = useState('');
  const [formError, setFormError] = useState('');
  const mutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ message: string }>('/auth/reset-password', {
          token,
          password,
        })
      ).data,
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = z
      .string()
      .min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد')
      .safeParse(password);
    if (!result.success || !token) {
      setFormError(
        !token
          ? 'نشانه بازیابی وجود ندارد'
          : (result.error?.issues[0]?.message ?? 'رمز عبور معتبر نیست'),
      );
      return;
    }
    setFormError('');
    void mutation.mutateAsync().catch(() => undefined);
  }

  return (
    <div className="container auth-page">
      <Seo
        title="بازیابی رمز عبور"
        description="تعیین رمز عبور جدید ElemenHost."
        path="/reset-password"
      />
      <form className="card form-card" onSubmit={submit}>
        <h1>رمز عبور جدید</h1>
        {formError && <p className="form-error">{formError}</p>}
        {mutation.isError && (
          <p className="form-error">{getErrorMessage(mutation.error)}</p>
        )}
        {mutation.isSuccess ? (
          <>
            <p className="form-success">{mutation.data.message}</p>
            <Link className="button" to="/login">
              ورود به حساب
            </Link>
          </>
        ) : (
          <>
            <label className="field">
              <span>رمز عبور جدید</span>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                autoComplete="new-password"
              />
            </label>
            <button
              className="button"
              type="submit"
              disabled={mutation.isPending}
            >
              تغییر رمز عبور
            </button>
          </>
        )}
      </form>
    </div>
  );
}

import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { z } from 'zod';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [formError, setFormError] = useState('');
  const mutation = useMutation({
    mutationFn: async () =>
      (
        await api.post<{ message: string; devResetToken?: string }>(
          '/auth/forgot-password',
          { email },
        )
      ).data,
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = z.string().email('ایمیل معتبر نیست').safeParse(email);
    if (!result.success) {
      setFormError(result.error.issues[0]?.message ?? 'ایمیل معتبر نیست');
      return;
    }
    setFormError('');
    void mutation.mutateAsync().catch(() => undefined);
  }

  return (
    <div className="container auth-page">
      <Seo
        title="فراموشی رمز عبور"
        description="بازیابی رمز عبور حساب ElemenHost."
        path="/forgot-password"
      />
      <form className="card form-card" onSubmit={submit}>
        <h1>فراموشی رمز عبور</h1>
        <p>ایمیل حساب خود را وارد کنید تا دستور بازیابی ثبت شود.</p>
        {formError && <p className="form-error">{formError}</p>}
        {mutation.isError && (
          <p className="form-error">{getErrorMessage(mutation.error)}</p>
        )}
        {mutation.isSuccess && (
          <p className="form-success">{mutation.data.message}</p>
        )}
        {mutation.data?.devResetToken && (
          <Link
            className="button button-secondary"
            to={`/reset-password?token=${mutation.data.devResetToken}`}
          >
            ادامه بازیابی در حالت توسعه
          </Link>
        )}
        <label className="field">
          <span>ایمیل</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
          />
        </label>
        <button className="button" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'در حال ثبت...' : 'ثبت درخواست بازیابی'}
        </button>
        <div className="form-links">
          <Link to="/login">بازگشت به ورود</Link>
        </div>
      </form>
    </div>
  );
}

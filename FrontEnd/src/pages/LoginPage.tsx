import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Seo } from '../components/Seo';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../services/api';

const loginSchema = z.object({
  email: z.string().email('ایمیل معتبر نیست'),
  password: z.string().min(1, 'رمز عبور را وارد کنید'),
});

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [values, setValues] = useState({ email: '', password: '' });
  const [formError, setFormError] = useState('');
  const mutation = useMutation({
    mutationFn: login,
    onSuccess: () =>
      navigate(
        (location.state as { from?: string } | null)?.from ??
          '/account/dashboard',
        { replace: true },
      ),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = loginSchema.safeParse(values);
    if (!result.success) {
      setFormError(result.error.issues[0]?.message ?? 'اطلاعات را بررسی کنید');
      return;
    }
    setFormError('');
    void mutation.mutateAsync(values).catch(() => undefined);
  }

  return (
    <div className="container auth-page">
      <Seo
        title="ورود"
        description="ورود به حساب کاربری ElemenHost."
        path="/login"
      />
      <form className="card form-card" onSubmit={submit}>
        <span className="eyebrow">حساب کاربری</span>
        <h1>ورود به ElemenHost</h1>
        {formError && <p className="form-error">{formError}</p>}
        {mutation.isError && (
          <p className="form-error">{getErrorMessage(mutation.error)}</p>
        )}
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
          <span>رمز عبور</span>
          <input
            type="password"
            value={values.password}
            onChange={(event) =>
              setValues({ ...values, password: event.target.value })
            }
            autoComplete="current-password"
          />
        </label>
        <button className="button" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'در حال ورود...' : 'ورود'}
        </button>
        <div className="form-links">
          <Link to="/forgot-password">فراموشی رمز عبور</Link>
          <Link to="/register">ساخت حساب جدید</Link>
        </div>
      </form>
    </div>
  );
}

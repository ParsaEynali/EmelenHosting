import { useMutation } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { Seo } from '../components/Seo';
import { useAuth } from '../hooks/useAuth';
import { getErrorMessage } from '../services/api';

const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'نام و نام خانوادگی را وارد کنید'),
  email: z.string().email('ایمیل معتبر نیست'),
  password: z.string().min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد'),
});

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState({
    fullName: '',
    email: '',
    password: '',
  });
  const [formError, setFormError] = useState('');
  const mutation = useMutation({
    mutationFn: register,
    onSuccess: () => navigate('/account/dashboard'),
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    const result = registerSchema.safeParse(values);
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
        title="ثبت‌نام"
        description="ساخت حساب کاربری ElemenHost."
        path="/register"
      />
      <form className="card form-card" onSubmit={submit}>
        <span className="eyebrow">حساب جدید</span>
        <h1>ثبت‌نام در ElemenHost</h1>
        {formError && <p className="form-error">{formError}</p>}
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
          <span>رمز عبور</span>
          <input
            type="password"
            value={values.password}
            onChange={(event) =>
              setValues({ ...values, password: event.target.value })
            }
            autoComplete="new-password"
          />
        </label>
        <button className="button" type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'در حال ثبت...' : 'ساخت حساب'}
        </button>
        <div className="form-links">
          <Link to="/login">قبلاً ثبت‌نام کرده‌ام</Link>
        </div>
      </form>
    </div>
  );
}

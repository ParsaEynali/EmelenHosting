import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';

export default function SettingsPage() {
  const queryClient = useQueryClient();
  const [soundEnabled, setSoundEnabled] = useState(false);
  const { data } = useQuery({
    queryKey: ['notification-settings'],
    queryFn: async () =>
      (
        await api.get<{ soundEnabled: boolean }>(
          '/account/notification-settings',
        )
      ).data,
  });
  useEffect(
    () => setSoundEnabled(data?.soundEnabled ?? false),
    [data?.soundEnabled],
  );
  const mutation = useMutation({
    mutationFn: async () =>
      api.patch('/account/notification-settings', { soundEnabled }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['notification-settings'],
      });
      void queryClient.invalidateQueries({ queryKey: ['notifications'] });
    },
  });

  return (
    <div>
      <Seo
        title="تنظیمات حساب"
        description="مدیریت تنظیمات حساب و اعلان‌ها."
        path="/account/settings"
      />
      <div className="page-heading">
        <div>
          <h1>تنظیمات حساب</h1>
          <p>ترجیحات اعلان و اطلاعات حساب را مدیریت کنید.</p>
        </div>
      </div>
      <div className="card content-card">
        <h2>اعلان صوتی</h2>
        <p>
          صدای کوتاه و اختیاری هنگام دریافت اعلان خوانده‌نشده جدید پخش می‌شود.
        </p>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={soundEnabled}
            onChange={(event) => setSoundEnabled(event.target.checked)}
          />
          <span>فعال‌سازی صدای اعلان</span>
        </label>
        <button
          className="button"
          type="button"
          disabled={mutation.isPending}
          onClick={() => void mutation.mutateAsync().catch(() => undefined)}
        >
          ذخیره تنظیم اعلان
        </button>
        {mutation.isError && (
          <p className="form-error">{getErrorMessage(mutation.error)}</p>
        )}
        {mutation.isSuccess && <p className="form-success">تنظیم ذخیره شد.</p>}
      </div>
      <div className="card content-card">
        <h2>اطلاعات حساب</h2>
        <p>برای تغییر نام و ایمیل به بخش پروفایل بروید.</p>
        <Link className="button button-secondary" to="/account/profile">
          مدیریت پروفایل
        </Link>
      </div>
    </div>
  );
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Role, User } from '../../types';
import { formatDate } from '../../utils/format';

interface AdminUser extends User {
  isActive: boolean;
  notificationSound: boolean;
  createdAt: string;
}

export default function AdminUsersPage() {
  const queryClient = useQueryClient();
  const { data, error } = useQuery({
    queryKey: ['admin-users'],
    queryFn: async () =>
      (await api.get<{ users: AdminUser[] }>('/admin/users')).data,
  });
  const update = useMutation({
    mutationFn: async (input: {
      id: string;
      role?: Role;
      isActive?: boolean;
    }) => api.patch(`/admin/users/${input.id}`, input),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });
  return (
    <div>
      <Seo
        title="مدیریت کاربران"
        description="مدیریت نقش و وضعیت کاربران."
        path="/admin/users"
      />
      <div className="page-heading">
        <div>
          <h1>مدیریت کاربران</h1>
          <p>نقش و وضعیت فعال بودن حساب‌ها را کنترل کنید.</p>
        </div>
      </div>
      {update.isError && (
        <p className="form-error">{getErrorMessage(update.error)}</p>
      )}
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>کاربر</th>
              <th>ایمیل</th>
              <th>نقش</th>
              <th>وضعیت</th>
              <th>ثبت‌نام</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {data?.users.map((user) => (
              <tr key={user.id}>
                <td>{user.fullName}</td>
                <td>{user.email}</td>
                <td>
                  <select
                    value={user.role}
                    onChange={(event) =>
                      void update
                        .mutateAsync({
                          id: user.id,
                          role: event.target.value as Role,
                        })
                        .catch(() => undefined)
                    }
                  >
                    <option value="USER">کاربر</option>
                    <option value="ADMIN">مدیر</option>
                  </select>
                </td>
                <td>{user.isActive ? 'فعال' : 'غیرفعال'}</td>
                <td>{formatDate(user.createdAt)}</td>
                <td>
                  <button
                    className="button button-small button-secondary"
                    type="button"
                    onClick={() =>
                      void update
                        .mutateAsync({ id: user.id, isActive: !user.isActive })
                        .catch(() => undefined)
                    }
                  >
                    {user.isActive ? 'غیرفعال کردن' : 'فعال کردن'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

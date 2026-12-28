import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Article, Category } from '../../types';
import { formatDate } from '../../utils/format';

export default function AdminArticlesPage() {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    published: false,
  });
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const { data, error } = useQuery({
    queryKey: ['admin-articles'],
    queryFn: async () =>
      (await api.get<{ articles: Article[] }>('/admin/articles')).data,
  });
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () =>
      (await api.get<{ categories: Category[] }>('/categories')).data,
  });
  const create = useMutation({
    mutationFn: async () =>
      api.post('/admin/articles', { ...values, categoryIds }),
    onSuccess: () => {
      setValues({
        title: '',
        slug: '',
        excerpt: '',
        content: '',
        published: false,
      });
      setCategoryIds([]);
      void queryClient.invalidateQueries({ queryKey: ['admin-articles'] });
      void queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
  });
  const toggle = useMutation({
    mutationFn: async (article: Article) =>
      api.patch(`/admin/articles/${article.id}`, {
        published: !article.published,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin-articles'] });
      void queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
  });

  function submit(event: FormEvent) {
    event.preventDefault();
    void create.mutateAsync().catch(() => undefined);
  }

  return (
    <div>
      <Seo
        title="مدیریت مقالات"
        description="مدیریت مقالات وبلاگ ElemenHost."
        path="/admin/articles"
      />
      <div className="page-heading">
        <div>
          <h1>مدیریت مقالات</h1>
          <p>مقاله جدید بنویسید یا انتشار آن‌ها را کنترل کنید.</p>
        </div>
      </div>
      <form className="card form-card" onSubmit={submit}>
        <h2>مقاله جدید</h2>
        {create.isError && (
          <p className="form-error">{getErrorMessage(create.error)}</p>
        )}
        <div className="form-grid">
          <label className="field">
            <span>عنوان</span>
            <input
              value={values.title}
              onChange={(event) =>
                setValues({ ...values, title: event.target.value })
              }
            />
          </label>
          <label className="field">
            <span>نشانی انگلیسی</span>
            <input
              dir="ltr"
              value={values.slug}
              onChange={(event) =>
                setValues({ ...values, slug: event.target.value })
              }
            />
          </label>
        </div>
        <label className="field">
          <span>خلاصه</span>
          <textarea
            rows={2}
            value={values.excerpt}
            onChange={(event) =>
              setValues({ ...values, excerpt: event.target.value })
            }
          />
        </label>
        <label className="field">
          <span>محتوا</span>
          <textarea
            rows={7}
            value={values.content}
            onChange={(event) =>
              setValues({ ...values, content: event.target.value })
            }
          />
        </label>
        <fieldset className="card">
          <legend>دسته‌بندی‌ها</legend>
          {categoriesData?.categories.map((category) => (
            <label className="checkbox-field" key={category.id}>
              <input
                type="checkbox"
                checked={categoryIds.includes(category.id)}
                onChange={(event) =>
                  setCategoryIds(
                    event.target.checked
                      ? [...categoryIds, category.id]
                      : categoryIds.filter((id) => id !== category.id),
                  )
                }
              />
              <span>{category.name}</span>
            </label>
          ))}
        </fieldset>
        <label className="checkbox-field">
          <input
            type="checkbox"
            checked={values.published}
            onChange={(event) =>
              setValues({ ...values, published: event.target.checked })
            }
          />
          <span>منتشر شود</span>
        </label>
        <button className="button" type="submit" disabled={create.isPending}>
          ایجاد مقاله
        </button>
      </form>
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>عنوان</th>
              <th>نشانی</th>
              <th>وضعیت</th>
              <th>تاریخ</th>
              <th>عملیات</th>
            </tr>
          </thead>
          <tbody>
            {data?.articles.map((article) => (
              <tr key={article.id}>
                <td>{article.title}</td>
                <td dir="ltr">{article.slug}</td>
                <td>{article.published ? 'منتشر شده' : 'پیش‌نویس'}</td>
                <td>{formatDate(article.createdAt)}</td>
                <td>
                  <button
                    className="button button-small button-secondary"
                    type="button"
                    onClick={() =>
                      void toggle.mutateAsync(article).catch(() => undefined)
                    }
                  >
                    {article.published ? 'به پیش‌نویس' : 'انتشار'}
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

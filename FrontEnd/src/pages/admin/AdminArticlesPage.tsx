import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent } from 'react';
import { MarkdownContent } from '../../components/MarkdownContent';
import { Seo } from '../../components/Seo';
import { api, getErrorMessage } from '../../services/api';
import type { Article, Category } from '../../types';
import { formatDate } from '../../utils/format';

const markdownGuide = '## عنوان بخش\nمتن **پررنگ** و *تأکیدی*\n\n- مورد اول\n- مورد دوم\n\n`inline code` و [لینک](https://example.com)\n\n```ts\nconst hosting = "ElemenHost";\n```';

export default function AdminArticlesPage() {
  const queryClient = useQueryClient();
  const [values, setValues] = useState({ title: '', slug: '', excerpt: '', content: '', published: false });
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [preview, setPreview] = useState(false);
  const { data, error } = useQuery({
    queryKey: ['admin-articles'],
    queryFn: async () => (await api.get<{ articles: Article[] }>('/admin/articles')).data,
  });
  const { data: categoriesData } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get<{ categories: Category[] }>('/categories')).data,
  });
  const create = useMutation({
    mutationFn: async () => api.post('/admin/articles', { ...values, categoryIds }),
    onSuccess: () => {
      setValues({ title: '', slug: '', excerpt: '', content: '', published: false });
      setCategoryIds([]);
      setPreview(false);
      void queryClient.invalidateQueries({ queryKey: ['admin-articles'] });
      void queryClient.invalidateQueries({ queryKey: ['articles'] });
    },
  });
  const toggle = useMutation({
    mutationFn: async (article: Article) => api.patch(`/admin/articles/${article.id}`, { published: !article.published }),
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
      <Seo title="مدیریت مقالات" description="نوشتن و انتشار مقاله‌های مجله ElemenHost با Markdown." path="/admin/articles" />
      <div className="page-heading"><div><h1>مدیریت مقالات</h1><p>مقاله‌های تخصصی را با Markdown بنویس و پیش از انتشار پیش‌نمایش بگیر.</p></div></div>
      <form className="card form-card" onSubmit={submit}>
        <h2>مقاله جدید</h2>
        {create.isError && <p className="form-error">{getErrorMessage(create.error)}</p>}
        <div className="form-grid">
          <label className="field"><span>عنوان</span><input required minLength={3} value={values.title} onChange={(event) => setValues({ ...values, title: event.target.value })} /></label>
          <label className="field"><span>نشانی انگلیسی</span><input required dir="ltr" pattern="[a-z0-9-]+" value={values.slug} onChange={(event) => setValues({ ...values, slug: event.target.value })} /></label>
        </div>
        <label className="field"><span>خلاصه مقاله</span><textarea rows={2} value={values.excerpt} onChange={(event) => setValues({ ...values, excerpt: event.target.value })} /></label>
        <div className="markdown-editor-toolbar">
          <strong>محتوای Markdown</strong>
          <button className="button button-small button-secondary" type="button" onClick={() => setValues({ ...values, content: markdownGuide })}>قرار دادن نمونه</button>
          <button className="button button-small button-secondary" type="button" onClick={() => setPreview(!preview)}>{preview ? 'ویرایش متن' : 'پیش‌نمایش'}</button>
        </div>
        {preview ? (
          <div className="card markdown-preview"><MarkdownContent content={values.content || 'پیش‌نمایش محتوا اینجا نمایش داده می‌شود.'} /></div>
        ) : (
          <label className="field"><span>متن مقاله</span><textarea dir="auto" rows={16} required value={values.content} placeholder={'# عنوان اصلی\n\nمتن مقاله...\n\n- مورد اول\n- مورد دوم'} onChange={(event) => setValues({ ...values, content: event.target.value })} /></label>
        )}
        <p className="muted markdown-help">پشتیبانی: تیترها، **متن پررنگ**، *ایتالیک*، لینک، فهرست، نقل‌قول، جدول و بلوک کد. HTML خام اجرا نمی‌شود.</p>
        <fieldset className="card"><legend>دسته‌بندی‌ها</legend>
          {categoriesData?.categories.map((category) => <label className="checkbox-field" key={category.id}><input type="checkbox" checked={categoryIds.includes(category.id)} onChange={(event) => setCategoryIds(event.target.checked ? [...categoryIds, category.id] : categoryIds.filter((id) => id !== category.id))} /><span>{category.name}</span></label>)}
        </fieldset>
        <label className="checkbox-field"><input type="checkbox" checked={values.published} onChange={(event) => setValues({ ...values, published: event.target.checked })} /><span>انتشار مقاله</span></label>
        <button className="button" type="submit" disabled={create.isPending}>{create.isPending ? 'در حال ذخیره...' : 'ذخیره مقاله'}</button>
      </form>
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="table-wrap"><table><thead><tr><th>عنوان</th><th>نشانی</th><th>وضعیت</th><th>تاریخ</th><th>عملیات</th></tr></thead>
        <tbody>{data?.articles.map((article) => <tr key={article.id}><td>{article.title}</td><td dir="ltr">{article.slug}</td><td>{article.published ? 'منتشر شده' : 'پیش‌نویس'}</td><td>{formatDate(article.createdAt)}</td><td><button className="button button-small button-secondary" type="button" disabled={toggle.isPending} onClick={() => void toggle.mutateAsync(article).catch(() => undefined)}>{article.published ? 'پیش‌نویس کردن' : 'انتشار'}</button></td></tr>)}</tbody>
      </table></div>
    </div>
  );
}

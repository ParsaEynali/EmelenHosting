import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';
import type { Article } from '../types';
import { formatDate } from '../utils/format';

export default function BlogPage() {
  const { data, isLoading, error } = useQuery({
    queryKey: ['articles'],
    queryFn: async () =>
      (await api.get<{ articles: Article[] }>('/articles')).data,
  });
  return (
    <div className="container section">
      <Seo
        title="وبلاگ"
        description="مقالات آموزشی درباره میزبانی، امنیت و بهینه‌سازی وب‌سایت."
        path="/blog"
      />
      <div className="section-heading">
        <span className="eyebrow">دانش‌نامه ElemenHost</span>
        <h1>وبلاگ</h1>
        <p>راهنماهای کاربردی برای انتخاب و نگهداری سرویس میزبانی.</p>
      </div>
      {isLoading && <p>در حال دریافت مقالات...</p>}
      {error && <p className="form-error">{getErrorMessage(error)}</p>}
      <div className="grid grid-3">
        {data?.articles.map((article) => (
          <article className="card article-card" key={article.id}>
            <div className="article-categories">
              {article.categories?.map((category) => (
                <span key={category.id}>{category.name}</span>
              ))}
            </div>
            <h2>
              <Link to={`/blog/${article.slug}`}>{article.title}</Link>
            </h2>
            <p>{article.excerpt}</p>
            <small>{formatDate(article.createdAt)}</small>
            <Link className="text-link" to={`/blog/${article.slug}`}>
              ادامه مقاله
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}

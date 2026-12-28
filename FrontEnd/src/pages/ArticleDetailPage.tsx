import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { Seo } from '../components/Seo';
import { api, getErrorMessage } from '../services/api';
import type { Article } from '../types';
import { formatDate } from '../utils/format';

export default function ArticleDetailPage() {
  const { slug = '' } = useParams();
  const { data, isLoading, error } = useQuery({
    queryKey: ['article', slug],
    queryFn: async () =>
      (await api.get<{ article: Article }>(`/articles/${slug}`)).data,
    enabled: Boolean(slug),
  });
  const article = data?.article;
  if (isLoading)
    return (
      <div className="container section">
        <p>در حال دریافت مقاله...</p>
      </div>
    );
  if (error || !article)
    return (
      <div className="container section">
        <p className="form-error">
          {error ? getErrorMessage(error) : 'مقاله پیدا نشد'}
        </p>
      </div>
    );
  return (
    <article className="container page-narrow section">
      <Seo
        title={article.title}
        description={article.excerpt}
        path={`/blog/${article.slug}`}
        jsonLd={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: article.title,
          description: article.excerpt,
          datePublished: article.createdAt,
        }}
      />
      <nav className="breadcrumb">
        <Link to="/blog">وبلاگ</Link>
        <span>/</span>
        <span>{article.title}</span>
      </nav>
      <h1>{article.title}</h1>
      <p className="lead">{article.excerpt}</p>
      <small className="muted">{formatDate(article.createdAt)}</small>
      <div className="card content-card article-content">
        {article.content
          ?.split('\n')
          .filter(Boolean)
          .map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}
      </div>
      <Link className="button button-secondary" to="/blog">
        بازگشت به وبلاگ
      </Link>
    </article>
  );
}

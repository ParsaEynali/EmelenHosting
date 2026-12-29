import { useQuery } from '@tanstack/react-query';
import type { CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api, getErrorMessage } from '../services/api';

type Site = {
  slug: string; domain: string; siteType: string; title: string; tagline: string;
  theme: { accent?: string; background?: string; surface?: string };
  content: { eyebrow?: string; heroTitle?: string; heroText?: string; primaryAction?: string; sections?: Array<{ title: string; text: string }>; services?: string[]; products?: Array<{ name: string; price: string; category: string }>; features?: string[]; contact?: string; aiSlug?: string };
  createdBy: string; company: string; visits: number;
};

export default function BotShowcasePage() {
  const { slug = '' } = useParams();
  const query = useQuery({
    queryKey: ['public-bot-site', slug],
    queryFn: async () => (await api.get<{ site: Site }>('/public/sites/' + encodeURIComponent(slug))).data.site,
    enabled: Boolean(slug),
  });
  const site = query.data;
  if (query.isLoading) return <div className="showcase-loading">در حال باز کردن وب‌سایت...</div>;
  if (query.isError || !site) return <main className="container section"><div className="card"><h1>این وب‌سایت در دسترس نیست</h1><p>{getErrorMessage(query.error)}</p><Link to="/">بازگشت به ElemenHost</Link></div></main>;
  const style = { '--showcase-accent': site.theme.accent ?? '#6478ee', '--showcase-bg': site.theme.background ?? '#0d1222', '--showcase-surface': site.theme.surface ?? '#171d32' } as CSSProperties;
  const dark = site.siteType !== 'ecommerce';
  return (
    <main className={'showcase-site ' + (dark ? 'showcase-dark' : 'showcase-light')} style={style} dir="rtl">
      <header className="showcase-nav"><a className="showcase-logo" href="#top">{site.title}</a><nav><a href="#about">درباره</a><a href="#work">خدمات</a><a href="#contact">تماس</a></nav><span>{site.domain}</span></header>
      <section className="showcase-hero" id="top"><div className="showcase-orbit"></div><div className="showcase-hero-copy"><span className="showcase-eyebrow">{site.content.eyebrow ?? site.company}</span><h1>{site.content.heroTitle ?? site.title}</h1><p>{site.content.heroText ?? site.tagline}</p><a className="showcase-cta" href={site.content.aiSlug ? '/ai/' + site.content.aiSlug : '#work'}>{site.content.primaryAction ?? 'بیشتر بدانید'} <b>←</b></a></div><div className="showcase-hero-art"><div className="showcase-art-window"><div className="showcase-window-dots">● ● ●</div><div className="showcase-art-line wide"></div><div className="showcase-art-line"></div><div className="showcase-art-grid"><i></i><i></i><i></i></div><div className="showcase-art-pill"></div></div></div></section>
      <section className="showcase-section" id="about"><span className="showcase-eyebrow">A LITTLE ABOUT US</span><h2>{site.tagline}</h2><div className="showcase-section-grid">{(site.content.sections ?? []).map((section) => <article key={section.title}><span>✳</span><h3>{section.title}</h3><p>{section.text}</p></article>)}</div></section>
      {site.content.products && <section className="showcase-section showcase-products" id="work"><span className="showcase-eyebrow">SELECTED PRODUCTS</span><h2>انتخاب‌های این مجموعه</h2><div className="showcase-product-grid">{site.content.products.map((product) => <article key={product.name}><div className="showcase-product-art">{product.name.slice(0, 1)}</div><small>{product.category}</small><h3>{product.name}</h3><strong>{product.price}</strong><button>مشاهده محصول</button></article>)}</div></section>}
      {site.content.services && <section className="showcase-section" id="work"><span className="showcase-eyebrow">WHAT WE DO</span><h2>چطور می‌توانیم کمک کنیم؟</h2><div className="showcase-chip-list">{site.content.services.map((service) => <span key={service}>{service}</span>)}</div></section>}
      {site.content.features && <section className="showcase-section"><span className="showcase-eyebrow">BUILT FOR YOUR FLOW</span><h2>امکانات کلیدی</h2><div className="showcase-chip-list">{site.content.features.map((feature) => <span key={feature}>{feature}</span>)}</div></section>}
      <footer className="showcase-footer" id="contact"><div><h2>{site.title}</h2><p>{site.tagline}</p></div><a href={'mailto:' + (site.content.contact ?? 'hello@example.com')}>{site.content.contact ?? 'تماس با ما'}</a><small>© {new Date().getFullYear()} {site.domain}</small></footer>
      <Link className="showcase-hosting-link" to="/">Powered by ElemenHost</Link>
    </main>
  );
}

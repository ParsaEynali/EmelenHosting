import { useEffect } from 'react';

interface SeoProps {
  title: string;
  description: string;
  path?: string;
  jsonLd?: Record<string, unknown>;
}

function ensureMeta(selector: string, attributes: Record<string, string>) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    Object.entries(attributes).forEach(([key, value]) =>
      element?.setAttribute(key, value),
    );
    document.head.appendChild(element);
  }
  return element;
}

export function Seo({ title, description, path = '/', jsonLd }: SeoProps) {
  useEffect(() => {
    document.title = `${title} | ElemenHost`;
    const url = `${window.location.origin}${path}`;
    const descriptionMeta = ensureMeta('meta[name="description"]', {
      name: 'description',
    });
    descriptionMeta.content = description;
    const ogTitle = ensureMeta('meta[property="og:title"]', {
      property: 'og:title',
    });
    ogTitle.content = title;
    const ogDescription = ensureMeta('meta[property="og:description"]', {
      property: 'og:description',
    });
    ogDescription.content = description;
    const ogUrl = ensureMeta('meta[property="og:url"]', { property: 'og:url' });
    ogUrl.content = url;
    let canonical = document.head.querySelector<HTMLLinkElement>(
      'link[rel="canonical"]',
    );
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = url;
    let structuredDataScript =
      document.head.querySelector<HTMLScriptElement>('#structured-data');
    if (jsonLd) {
      if (!structuredDataScript) {
        structuredDataScript = document.createElement('script');
        structuredDataScript.id = 'structured-data';
        structuredDataScript.type = 'application/ld+json';
        document.head.appendChild(structuredDataScript);
      }
      structuredDataScript.textContent = JSON.stringify(jsonLd);
    } else {
      structuredDataScript?.remove();
    }
  }, [description, jsonLd, path, title]);

  return null;
}

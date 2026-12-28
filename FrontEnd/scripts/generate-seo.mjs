import { mkdir, writeFile } from 'node:fs/promises';

const siteUrl = (
  process.env.VITE_SITE_URL ?? 'https://example.invalid'
).replace(/\/+$/, '');
const routes = [
  '/',
  '/about',
  '/contact',
  '/services',
  '/products',
  '/products/python-host',
  '/products/nodejs-host',
  '/products/linux-host',
  '/products/wordpress-host',
  '/products/woocommerce-host',
  '/products/vps',
  '/products/special-personal-servers',
  '/plans/compare',
  '/faq',
  '/blog',
  '/blog/choose-hosting-plan',
  '/blog/website-security-checklist',
  '/blog/website-performance',
  '/terms',
  '/privacy',
  '/login',
  '/register',
];
const urls = routes
  .map((route) => `  <url><loc>${siteUrl}${route}</loc></url>`)
  .join('\n');
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
const robots = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
const publicDirectory = new URL('../public/', import.meta.url);

await mkdir(publicDirectory, { recursive: true });
await writeFile(new URL('sitemap.xml', publicDirectory), sitemap);
await writeFile(new URL('robots.txt', publicDirectory), robots);

if (siteUrl === 'https://example.invalid') {
  console.warn(
    'Set VITE_SITE_URL to the production domain before publishing SEO files.',
  );
}

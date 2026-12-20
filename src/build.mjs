// Сборка статических страниц лендинга Meevi.
// Запуск: node src/build.mjs (из папки meevi)
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CONTENT, SITE_URL } from './content.mjs';
import { renderHome, renderPrivacy, esc } from './templates.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const site = join(root, 'site');

async function write(rel, content) {
  const target = join(site, rel);
  await mkdir(dirname(target), { recursive: true });
  await writeFile(target, content, 'utf8');
  console.log(`  ${rel.padEnd(24)} ${(Buffer.byteLength(content) / 1024).toFixed(1)} KB`);
}

function sitemap() {
  const urls = [
    { loc: '/', ru: '/', en: '/en/' },
    { loc: '/en/', ru: '/', en: '/en/' },
    { loc: '/privacy.html', ru: '/privacy.html', en: '/en/privacy.html' },
    { loc: '/en/privacy.html', ru: '/privacy.html', en: '/en/privacy.html' },
  ];
  const today = new Date().toISOString().slice(0, 10);
  const body = urls
    .map(
      (u) => `  <url>
    <loc>${SITE_URL}${u.loc}</loc>
    <lastmod>${today}</lastmod>
    <xhtml:link rel="alternate" hreflang="ru" href="${SITE_URL}${u.ru}"/>
    <xhtml:link rel="alternate" hreflang="en" href="${SITE_URL}${u.en}"/>
    <xhtml:link rel="alternate" hreflang="x-default" href="${SITE_URL}${u.ru}"/>
  </url>`
    )
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${body}
</urlset>
`;
}

function notFound() {
  return `<!doctype html>
<html lang="ru">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex">
  <title>Страница не найдена — Meevi</title>
  <link rel="icon" href="/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/css/styles.css">
</head>
<body class="page-404">
  <main class="not-found" id="main">
    <p class="not-found-code">404</p>
    <h1>Такой страницы нет</h1>
    <p>Возможно, ссылка устарела. Вернитесь на главную или напишите нам.</p>
    <div class="not-found-actions">
      <a class="btn btn--primary btn--lg" href="/">На главную</a>
      <a class="btn btn--outline btn--lg" href="/en/" hreflang="en" lang="en">English version</a>
    </div>
  </main>
</body>
</html>
`;
}

console.log('Сборка Meevi:');
await write('index.html', renderHome(CONTENT.ru));
await write('privacy.html', renderPrivacy(CONTENT.ru));
await write('en/index.html', renderHome(CONTENT.en));
await write('en/privacy.html', renderPrivacy(CONTENT.en));
await write('404.html', notFound());
await write('sitemap.xml', sitemap());
await write('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${SITE_URL}/sitemap.xml\n`);
if (SITE_URL.includes('.example')) {
  console.warn('\nВнимание: SITE_URL сейчас https://meevi.example — замените домен через переменную SITE_URL при сборке.');
}
console.log('Готово.');

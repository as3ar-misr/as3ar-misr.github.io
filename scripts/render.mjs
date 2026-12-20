// Shared rendering helpers for the أسعار مصر static site.
import fs from 'node:fs';
import path from 'node:path';
const SRC = path.resolve(new URL('..', import.meta.url).pathname, 'src');
const CSS = fs.readFileSync(path.join(SRC, 'style.css'), 'utf8');
const JS = fs.readFileSync(path.join(SRC, 'app.js'), 'utf8');
export const SITE = {
  name: 'اسعار مصر',
  url: process.env.SITE_URL || 'https://as3ar-misr.surge.sh',
  tagline: 'أسعار الدولار والذهب والدواجن والبيض في مصر',
};

const NUM = (d) => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });

export function nf(v, d = 0) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return NUM(d).format(v);
}
export function int(v) { return nf(Math.round(v), 0); }

const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

function cairoParts(iso) {
  const d = new Date(iso);
  const fmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false, weekday: 'short' });
  const p = Object.fromEntries(fmt.formatToParts(d).map((x) => [x.type, x.value]));
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday);
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour % 24, mi: +p.minute, wd };
}
export function arDate(iso) {
  const { y, mo, d, wd } = cairoParts(iso);
  return `${DAYS[wd]} ${d} ${MONTHS[mo - 1]} ${y}`;
}
export function arShortDate(iso) {
  const { y, mo, d } = cairoParts(iso);
  return `${d} ${MONTHS[mo - 1]} ${y}`;
}
export function arTime(iso) {
  const { h, mi } = cairoParts(iso);
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(mi).padStart(2, '0')} ${h < 12 ? 'ص' : 'م'}`;
}
export function arStamp(iso) { return `${arDate(iso)}، ${arTime(iso)}`; }
export function iso(isoStr) { return new Date(isoStr).toISOString(); }

export function ageHours(isoStr, now) {
  return (new Date(now).getTime() - new Date(isoStr).getTime()) / 36e5;
}

export function badge(isLive, ageH, staleAfter = 6) {
  if (isLive && ageH <= staleAfter) return '<span class="badge live"><i></i>مباشر</span>';
  if (isLive) return '<span class="badge stale"><i></i>آخر قراءة ناجحة</span>';
  return '<span class="badge stale"><i></i>غير مباشر</span>';
}

export function esc(s) {
  return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

const NAV = [
  ['/', 'الرئيسية'],
  ['/dollar.html', 'الدولار'],
  ['/gold-21.html', 'الذهب 21'],
  ['/gold-24.html', 'الذهب 24'],
  ['/poultry.html', 'الدواجن والبيض'],
  ['/mobiles.html', 'الموبايلات'],
  ['/sources.html', 'المصادر'],
];

export function shell({ title, desc, slug, body, schema, navLabel }) {
  const url = SITE.url + (slug === '/' ? '/' : slug);
  const navHtml = NAV.map(([href, label]) => `<a href="${href}"${label === navLabel ? ' aria-current="page"' : ''}>${label}</a>`).join('');
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:locale" content="ar_EG">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:image" content="https://as3ar-misr.github.io/assets/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="اسعار مصر">
<meta name="twitter:image" content="https://as3ar-misr.github.io/assets/og.png">
<meta name="theme-color" content="#0e7c66">
<style>${CSS}</style>
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Crect width='24' height='24' rx='7' fill='%230e7c66'/%3E%3Cpath d='M6.2 15.9l4.6-5.2 2.6 2.5 4.2-4.8' fill='none' stroke='%23ffffff' stroke-width='2.7' stroke-linecap='round' stroke-linejoin='round'/%3E%3Ccircle cx='17.8' cy='8.2' r='1.9' fill='%23f2c14e'/%3E%3C/svg%3E" type="image/svg+xml">
${schema ? `<script type="application/ld+json">${JSON.stringify(schema)}</script>` : ''}
</head>
<body>
<header class="site"><div class="wrap">
<a class="brand" href="/"><svg class="mark" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><rect width="24" height="24" rx="7" fill="#0e7c66"/><path d="M6.2 15.9l4.6-5.2 2.6 2.5 4.2-4.8" fill="none" stroke="#ffffff" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/><circle cx="17.8" cy="8.2" r="1.9" fill="#f2c14e"/></svg><span class="wm">${SITE.name}</span></a>
<nav class="top">${navHtml}</nav>
</div></header>
<main class="wrap">
${body}
</main>
<footer class="site"><div class="wrap">
<p>${SITE.name} — صفحة أسعار مستقلة. الأرقام منقولة كما هي من المصادر المذكورة مع كل سعر، ووقت القراءة ظاهر بجانب كل رقم.</p>
<p>الأسعار استرشادية وقد تختلف من محل لآخر وحسب الكمية والمحافظة. ليست نصيحة مالية أو تجارية.</p>
<p><a href="/sources.html">المصادر ومنهجية التحديث</a> · <a href="/">الرئيسية</a></p>
</div></footer>
<script>${JS}</script>
</body>
</html>`;
}

export function webPageSchema({ title, desc, slug, modified, name }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name,
    headline: title,
    description: desc,
    url: SITE.url + (slug === '/' ? '/' : slug),
    inLanguage: 'ar-EG',
    dateModified: modified,
    isPartOf: { '@type': 'WebSite', name: SITE.name, url: SITE.url },
    publisher: { '@type': 'Organization', name: SITE.name, url: SITE.url },
  };
}

export function priceSchema({ name, slug, modified, price, source, unitText }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name,
    url: SITE.url + slug,
    description: `${name} — السعر بالجنيه المصري كما نشره ${source.name}، مقروء في ${modified}.`,
    additionalProperty: [{ '@type': 'PropertyValue', name: 'العملة', value: 'EGP' }],
    offers: {
      '@type': 'Offer',
      price: String(price),
      priceCurrency: 'EGP',
      availability: 'https://schema.org/InStock',
      priceValidUntil: modified.slice(0, 10),
      seller: { '@type': 'Organization', name: source.name, url: source.url },
      eligibleQuantity: unitText ? { '@type': 'QuantitativeValue', unitText } : undefined,
    },
  };
}

export function breadcrumbs(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: SITE.url + it.href })),
  };
}

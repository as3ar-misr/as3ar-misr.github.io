// Small building blocks shared by every page.
import * as R from './render.mjs';

export function card({ title, value, unit = 'جنيه', sub = '', srcName, srcUrl, readAt, live, ageH, cls = '', extra = '', badgeHtml }) {
  return `<div class="card ${cls}">
<h3>${title}</h3>
<div class="big"><span class="num">${value}</span><span class="cur">${unit}</span></div>
${sub ? `<div class="sub">${sub}</div>` : ''}
${extra}
<div class="src">${badgeHtml || R.badge(live, ageH)} · المصدر: <a href="${srcUrl}" target="_blank" rel="nofollow noopener">${srcName}</a><br>وقت القراءة: <time datetime="${R.iso(readAt)}">${R.arStamp(readAt)}</time></div>
</div>`;
}

export function priceTable(rows) {
  const head = '<tr><th>السعر</th><th>القيمة</th><th>وقت القراءة والمصدر</th></tr>';
  const body = rows.map((r) => `<tr><td>${r.label}</td><td class="n">${r.value}</td><td>${r.meta}</td></tr>`).join('');
  return `<table class="prices">${head}${body}</table>`;
}

export function note(text, warn = false) {
  return `<div class="note${warn ? ' warn' : ''}">${text}</div>`;
}

export function links(items) {
  return `<div class="links">${items.map((i) => `<a href="${i.href}">${i.label}${i.small ? `<small>${i.small}</small>` : ''}</a>`).join('')}</div>`;
}

export function pageStamp(now) {
  return `<p class="stamp">آخر تحديث لهذه الصفحة: <time datetime="${R.iso(now)}">${R.arStamp(now)}</time> بتوقيت القاهرة.</p>`;
}

export function srcLine(entry, now, { showStamp = true } = {}) {
  const age = R.ageHours(entry.read_at, now);
  const parts = [`${R.badge(entry.live, age)} المصدر: <a href="${entry.source.url}" target="_blank" rel="nofollow noopener">${entry.source.name}</a>`];
  parts.push(`وقت القراءة: <time datetime="${R.iso(entry.read_at)}">${R.arStamp(entry.read_at)}</time>`);
  if (showStamp && entry.stamp) parts.push(`توقيت المصدر كما يعلنه: ${entry.stamp}`);
  if (entry.source_updated) parts.push(`توقيت المصدر: ${R.arStamp(entry.source_updated)}`);
  return parts.join(' · ');
}

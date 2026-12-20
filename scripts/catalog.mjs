// Product price pages: one section per brand store, every price with its store
// name and read time. Nothing is estimated and no store is invented.
import * as R from './render.mjs';
import { card, note, links, pageStamp } from './components.mjs';

export const EXCLUDED_PHONE_BRANDS = [
  ['شاومي', 'صفحة mi.com/eg بتعلن السعر بصفر (0.00 EGP) للموبايلات، يعني مفيش سعر بيع منشور نقدر نقراه.'],
  ['أوبو', 'صفحة oppo.com/eg/smartphones مفيهاش أي سعر بالجنيه في الصفحة نفسها.'],
  ['إنفينيكس', 'صفحة infinixmobility.com/eg/smartphones مفيهاش أسعار في الصفحة.'],
  ['ريلمي', 'realme.com/eg مفيهاش سعر منشور للبيع في مصر.'],
  ['هونر', 'honor.com/eg/phones مفيهاش أسعار بالجنيه.'],
  ['أبل', 'صفحة منتج أبل لمصر مفيهاش سعر بالجنيه في الصفحة اللي وصلناها.'],
  ['تكنو', 'tecno-mobile.com/eg مفيهاش أسعار منشورة.'],
];

function storeSection(cat) {
  const items = [...cat.items].sort((a, b) => a.price - b.price);
  const rows = items.map((p) => `<tr>
<td>${p.name}</td>
<td class="n"><strong>${R.int(p.price)}</strong> جنيه</td>
<td><time datetime="${R.iso(cat.read_at)}">${R.arStamp(cat.read_at)}</time></td>
<td><a class="buy" href="${p.url}" target="_blank" rel="nofollow noopener">صفحة المنتج</a></td>
</tr>`).join('');
  return `
<h2>${cat.heading}</h2>
<p class="stamp">المتجر: <a href="${cat.source.url}" target="_blank" rel="nofollow noopener">${cat.source.name}</a> · وقت القراءة: <time datetime="${R.iso(cat.read_at)}">${R.arStamp(cat.read_at)}</time> ${R.badge(cat.live, R.ageHours(cat.read_at, Date.now()))}</p>
<table class="prices">
<tr><th>الموديل</th><th>السعر</th><th>وقت القراءة</th><th>المنتج</th></tr>
${rows}
</table>`;
}

export function catalogPage(spec, cat, NOW, D) {
  const items = [...cat.items].sort((a, b) => a.price - b.price);
  const low = items[0], high = items[items.length - 1];
  const title = `${spec.titlePhrase} ${D}.. من ${R.int(low.price)} جنيه`;
  const body = `
<h1>${spec.titlePhrase} ${D}</h1>
<p class="lead">أرخص ${spec.unit} على ${cat.source.name} النهاردة <strong>${low.name}</strong> بـ <strong>${R.int(low.price)} جنيه</strong>، وأغلى واحد <strong>${high.name}</strong> بـ ${R.int(high.price)} جنيه. الأرقام دي أسعار المتجر الرسمي للعلامة، وكل سطر جنبه وقت القراءة ولينك صفحة المنتج.</p>
${pageStamp(NOW)}
${!cat.live ? note('المتجر لم يستجب في آخر قراءة، فالأرقام المعروضة هي آخر أسعار صحيحة مسجّلة مع وقتها، وليست أسعارًا لحظية.', true) : ''}
<div class="grid two">
${card({ title: `أرخص ${spec.unit}`, value: R.int(low.price), sub: low.name, srcName: cat.source.name, srcUrl: cat.source.url, readAt: cat.read_at, live: cat.live, ageH: R.ageHours(cat.read_at, NOW) })}
${card({ title: `أغلى ${spec.unit}`, value: R.int(high.price), sub: high.name, srcName: cat.source.name, srcUrl: cat.source.url, readAt: cat.read_at, live: cat.live, ageH: R.ageHours(cat.read_at, NOW) })}
</div>
${storeSection(cat)}
${note(`الأسعار دي من ${cat.source.name} بس، ومش مقارنة بين متاجر. السعر النهائي عند الشراء هو اللي يظهر في صفحة المنتج، وممكن يختلف لو فيه عرض أو تقسيط.`)}
${spec.extra || ''}
${spec.excluded ? `<h2>براندات تانية</h2>
<p>البراندات اللي بتبيع في مصر بس صفحة متجرها مش بتنشر سعر نقدر نقراه، فمش بنحط لها أرقام:</p>
<ul class="miss">${spec.excluded.map(([b, why]) => `<li><strong>${b}:</strong> ${why}</li>`).join('')}</ul>` : ''}
<h2>صفحات تانية</h2>
${links(spec.links)}
`;
  const desc = `${spec.titlePhrase} ${D}: ${items.length} موديل بسعر ${cat.source.name}، من ${R.int(low.price)} جنيه. كل سعر مع وقت قراءته ولينك المنتج.`;
  const schema = [
    R.webPageSchema({ title, desc, slug: spec.slug, modified: R.iso(NOW), name: title }),
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: spec.titlePhrase,
      numberOfItems: items.length,
      itemListElement: items.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Product',
          name: p.name,
          url: p.url,
          offers: { '@type': 'Offer', price: String(p.price), priceCurrency: 'EGP', availability: 'https://schema.org/InStock', seller: { '@type': 'Organization', name: cat.source.name, url: cat.source.url } },
        },
      })),
    },
    R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: spec.navLabel, href: spec.slug }]),
  ];
  return { slug: spec.slug, priority: '0.8', title: spec.navLabel, html: R.shell({ title: `${title} | ${R.SITE.name}`, desc, slug: spec.slug, navLabel: spec.navLabel, body, schema }) };
}

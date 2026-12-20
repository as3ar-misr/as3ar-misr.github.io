// Builds the whole site into dist/ from data/prices.json.
import fs from 'node:fs';
import path from 'node:path';
import * as R from './render.mjs';
import { card, priceTable, note, links, pageStamp, srcLine } from './components.mjs';


const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const OUT = path.join(ROOT, 'docs');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'prices.json'), 'utf8'));
const P = data.prices, M = data.markets, NOW = data.generated_at;
const D = R.arDate(NOW);

const usd = P.usd, eur = P.eur, usdC = P.usd_cbe, eurC = P.eur_cbe;
const g21 = P.gold21, g24 = P.gold24, g18 = P.gold18;
const PH = data.phones || null;
const ch = M.chicken_white, sa = M.sasso, mo = M.mothers, ba = M.baladi, ew = M.eggs_white, er = M.eggs_red;

const usdTxt = usd ? R.nf(usd.value, 2) : '—';
const eurTxt = eur ? R.nf(eur.value, 2) : '—';
const g21Txt = g21 ? R.int(g21.sell) : '—';
const chTxt = ch && ch.farm ? R.int(ch.farm.value) : '—';

const rng = (a, b) => `<span class="num">${R.int(a)}–${R.int(b)}</span>`;
const allPages = [];
function page(slug, html, extra = {}) {
  allPages.push({ slug, html, ...extra });
  return html;
}

// ---------- home ----------
function homePage() {
  const cards = [
    usd && card({ title: 'سعر الدولار النهاردة (سعر السوق)', value: `<span data-fx="USD">${usdTxt}</span>`, sub: `سعر السوق مقابل الجنيه المصري${usdC ? ` · البنك المركزي: ${R.nf(usdC.buy, 4)} شراء / ${R.nf(usdC.sell, 4)} بيع` : ''}`, srcName: usd.source.name, srcUrl: usd.source.url, readAt: usd.read_at, live: usd.live, ageH: R.ageHours(usd.read_at, NOW), badgeHtml: `<span class="badge live" data-fx-badge="USD"><i></i>${usd.live ? 'مباشر' : 'غير مباشر'}</span>` }),
    eur && card({ title: 'سعر اليورو النهاردة', value: `<span data-fx="EUR">${eurTxt}</span>`, sub: eurC ? `البنك المركزي: ${R.nf(eurC.buy, 4)} شراء / ${R.nf(eurC.sell, 4)} بيع` : '', srcName: eur.source.name, srcUrl: eur.source.url, readAt: eur.read_at, live: eur.live, ageH: R.ageHours(eur.read_at, NOW), badgeHtml: `<span class="badge live" data-fx-badge="EUR"><i></i>${eur.live ? 'مباشر' : 'غير مباشر'}</span>` }),
    g21 && card({ cls: 'gold', title: 'جرام الذهب عيار 21', value: R.int(g21.sell), sub: `شراء ${R.int(g21.buy)} جنيه${g21.change ? ` · التغير ${g21.change}` : ''}`, srcName: g21.source.name, srcUrl: g21.source.url, readAt: g21.read_at, live: g21.live, ageH: R.ageHours(g21.read_at, NOW) }),
    g24 && card({ cls: 'gold', title: 'جرام الذهب عيار 24', value: R.int(g24.sell), sub: `شراء ${R.int(g24.buy)} جنيه${g24.change ? ` · التغير ${g24.change}` : ''}`, srcName: g24.source.name, srcUrl: g24.source.url, readAt: g24.read_at, live: g24.live, ageH: R.ageHours(g24.read_at, NOW) }),
    g18 && card({ cls: 'gold', title: 'جرام الذهب عيار 18', value: R.int(g18.sell), sub: `شراء ${R.int(g18.buy)} جنيه${g18.change ? ` · التغير ${g18.change}` : ''}`, srcName: g18.source.name, srcUrl: g18.source.url, readAt: g18.read_at, live: g18.live, ageH: R.ageHours(g18.read_at, NOW) }),
    ch && card({ title: 'كيلو الفراخ البيضاء', value: R.int(ch.farm.value), sub: `من المزرعة${ch.farm.announced ? ` (المعلن ${R.int(ch.farm.announced)})` : ''} · في المحل ${ch.shop ? `${R.int(ch.shop.avg)} جنيه` : 'غير متاح'}`, srcName: ch.farm.source.name, srcUrl: ch.farm.source.url, readAt: ch.farm.read_at, live: ch.farm.live, ageH: R.ageHours(ch.farm.read_at, NOW) }),
    ew && card({ title: 'طبق البيض الأبيض 30 بيضة', value: R.int(ew.shop.avg), sub: `في المحل ${rng(ew.shop.low, ew.shop.high)} جنيه · المزرعة ${rng(ew.farm.low, ew.farm.high)}`, srcName: ew.shop.source.name, srcUrl: ew.shop.source.url, readAt: ew.shop.read_at, live: ew.shop.live, ageH: R.ageHours(ew.shop.read_at, NOW) }),
    er && card({ title: 'طبق البيض الأحمر 30 بيضة', value: R.int(er.shop.avg), sub: `في المحل ${rng(er.shop.low, er.shop.high)} جنيه · المزرعة ${rng(er.farm.low, er.farm.high)}`, srcName: er.shop.source.name, srcUrl: er.shop.source.url, readAt: er.shop.read_at, live: er.shop.live, ageH: R.ageHours(er.shop.read_at, NOW) }),
  ].filter(Boolean).join('\n');

  const body = `
<h1>أسعار الدولار والذهب والدواجن والبيض النهاردة ${D}</h1>
<p class="lead">سعر الدولار النهاردة ${usdTxt} جنيه، وجرام الذهب عيار 21 بـ ${g21Txt} جنيه، وكيلو الفراخ البيضاء ${chTxt} جنيه من المزرعة. كل رقم هنا منقول من مصدر معلن، ومكتوب تحته اسم المصدر ووقت قراءته.</p>
${pageStamp(NOW)}
<div class="grid two">
${cards}
</div>
<h2>صفحات الأسعار</h2>
${links([
    { href: '/dollar.html', label: 'سعر الدولار النهاردة', small: `${usdTxt} جنيه` },
    { href: '/gold-21.html', label: 'سعر الذهب عيار 21', small: `${g21Txt} جنيه للجرام` },
    { href: '/gold-24.html', label: 'سعر الذهب عيار 24', small: g24 ? `${R.int(g24.sell)} جنيه للجرام` : '' },
    { href: '/gold-18.html', label: 'سعر الذهب عيار 18', small: g18 ? `${R.int(g18.sell)} جنيه للجرام` : '' },
    { href: '/euro.html', label: 'سعر اليورو النهاردة', small: `${eurTxt} جنيه` },
    { href: '/poultry.html', label: 'أسعار الدواجن والبيض اليوم', small: `الفراخ البيضاء ${chTxt} جنيه` },
    { href: '/mobiles.html', label: 'أسعار الموبايلات', small: PH && PH.items && PH.items.length ? `من ${R.int(Math.min(...PH.items.map((x) => x.price)))} جنيه` : '' },
    { href: '/sources.html', label: 'المصادر ومنهجية التحديث', small: 'مين المصدر وكل قد إيه بيتحدث' },
  ])}
<h2>إزاي بنجيب الأرقام</h2>
<p>الأسعار تُقرأ من مواقع المصادر نفسها (آي صاغة للذهب، البورصة ومواقع بورصة الدواجن للفراخ والبيض، البنك المركزي المصري وExchangeRate-API للعملات) وتُبنى في الصفحة مع وقت القراءة. لو مصدر وقع أو رجّع رقم غير مفهوم، بنعرض آخر رقم صحيح معروف مع وقته ونكتب إنه غير مباشر، ومبنخترعش رقم.</p>
${note('الصفحة تُحدَّث آليًا كل 15 دقيقة من المصادر المذكورة. آخر بناء: ' + R.arStamp(NOW) + ' بتوقيت القاهرة.')}
<p><a href="/sources.html">تفاصيل المصادر ووقت آخر قراءة لكل واحد منها</a></p>
`;

  const schema = [R.webPageSchema({ title: `أسعار الدولار والذهب والدواجن والبيض النهاردة ${D}`, desc: 'أسعار الدولار واليورو والذهب عيار 21 و24 و18 والدواجن والبيض في مصر، من مصادر معلنة ووقت قراءة ظاهر.', slug: '/', modified: R.iso(NOW), name: R.SITE.name })];
  return page('/', R.shell({
    title: `أسعار الدولار والذهب والدواجن والبيض النهاردة ${D} | ${R.SITE.name}`,
    desc: `سعر الدولار النهاردة ${usdTxt} جنيه، وجرام الذهب عيار 21 بـ ${g21Txt} جنيه، وكيلو الفراخ البيضاء ${chTxt} جنيه. أسعار محدثة من مصادر معلنة مع وقت القراءة.`,
    slug: '/', navLabel: 'الرئيسية', body, schema,
  }), { title: 'الرئيسية', href: '/', priority: '1.0' });
}


// ---------- currency pages ----------
function fxPage(spec) {
  const p = P[spec.key], c = P[spec.cbe];
  const val = p ? R.nf(p.value, 2) : '—';
  const title = `${spec.phrase} ${D}.. ${val} جنيه`;
  const cbeLine = c ? `والسعر الرسمي في البنك المركزي المصري ${R.nf(c.buy, 4)} جنيه شراء و${R.nf(c.sell, 4)} جنيه بيع.` : '';
  const rows = [];
  if (p) rows.push({ label: `سعر السوق (${p.source.name})`, value: `<span class="num" data-fx="${spec.base}">${val}</span> جنيه`, meta: srcLine(p, NOW) });
  if (c) {
    rows.push({ label: 'البنك المركزي المصري — شراء', value: `${R.nf(c.buy, 4)} جنيه`, meta: srcLine(c, NOW) });
    rows.push({ label: 'البنك المركزي المصري — بيع', value: `${R.nf(c.sell, 4)} جنيه`, meta: srcLine(c, NOW) });
  }
  const body = `
<h1>${spec.phrase} ${D}</h1>
<p class="lead">${spec.name} بـ <strong>${val} جنيه</strong> مصري حسب ${p ? p.source.name : '—'}${p ? ` (وقت القراءة: ${R.arStamp(p.read_at)})` : ''}. ${cbeLine}</p>
${pageStamp(NOW)}
<div class="grid two">
${p ? card({ title: `${spec.name} مقابل الجنيه المصري`, value: `<span data-fx="${spec.base}">${val}</span>`, sub: c ? `البنك المركزي: ${R.nf(c.buy, 4)} شراء / ${R.nf(c.sell, 4)} بيع` : '', srcName: p.source.name, srcUrl: p.source.url, readAt: p.read_at, live: p.live, ageH: R.ageHours(p.read_at, NOW), badgeHtml: `<span class="badge live" data-fx-badge="${spec.base}"><i></i>${p.live ? 'مباشر' : 'غير مباشر'}</span>` }) : ''}
</div>
<h2>${spec.phrase} — التفاصيل</h2>
${priceTable(rows)}
${p && !p.live ? note('المصدر لم يستجب في آخر قراءة، فالرقم المعروض هو آخر رقم صحيح مسجّل مع وقته، وليس سعرًا لحظيًا.', true) : ''}
<h2>ليه فيه رقمين لل${spec.short}؟</h2>
<p>سعر السوق هو الرقم اللي بتتعامل بيه البنوك والصرافات في السوق الحر، وبيتحرك على مدار اليوم. سعر البنك المركزي هو السعر الرسمي المعلن، وبيتحدث في أيام العمل. الفرق بينهم عادة صغير، وبيظهر أكتر وقت التقلبات.</p>
<h2>الصفحة بتتحدث إمتى؟</h2>
<p>بنقرأ المصدر آليًا كل 15 دقيقة، وبنكتب وقت القراءة تحت كل رقم. لو عايز تعرف المصدر بالتفصيل ووقت آخر قراءة ناجحة، شوف <a href="/sources.html">صفحة المصادر</a>.</p>
<h2>أسعار تانية</h2>
${links([
    { href: '/dollar.html', label: 'سعر الدولار النهاردة', small: `${usdTxt} جنيه` },
    { href: '/euro.html', label: 'سعر اليورو النهاردة', small: `${eurTxt} جنيه` },
    { href: '/gold-21.html', label: 'سعر الذهب عيار 21', small: `${g21Txt} جنيه` },
    { href: '/poultry.html', label: 'أسعار الدواجن والبيض اليوم', small: 'الفراخ والبيض' },
  ])}
`;
  const desc = `${spec.name} بـ ${val} جنيه مصري النهاردة ${D}. السعر من ${p ? p.source.name : 'المصدر'} مع وقت القراءة${c ? '، وسعر البنك المركزي المصري شراء وبيع' : ''}.`;
  const schema = [
    R.webPageSchema({ title, desc, slug: spec.slug, modified: R.iso(NOW), name: title }),
    p ? R.priceSchema({ name: `${spec.name} بالجنيه المصري`, slug: spec.slug, modified: R.iso(p.read_at), price: p.value, source: p.source, unitText: 'جنيه مصري' }) : null,
    R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: spec.phrase, href: spec.slug }]),
  ].filter(Boolean);
  return page(spec.slug, R.shell({ title: `${title} | ${R.SITE.name}`, desc, slug: spec.slug, navLabel: spec.nav, body, schema }), { title: spec.phrase, href: spec.slug, priority: '0.9' });
}

// ---------- gold pages ----------
function goldPage(k) {
  const g = P['gold' + k];
  const slug = `/gold-${k}.html`;
  const v = g ? R.int(g.sell) : '—';
  const title = k === '21' ? `سعر الذهب النهاردة ${D}.. جرام عيار 21 بـ ${v} جنيه` : `سعر جرام الذهب عيار ${k} النهاردة ${D}.. ${v} جنيه`;
  const h1 = k === '21' ? `سعر الذهب النهاردة ${D} — جرام عيار 21` : `سعر جرام الذهب عيار ${k} النهاردة ${D}`;
  const rows = g ? [
    { label: 'سعر البيع (اللي بتشتري بيه الجرام)', value: `${R.int(g.sell)} جنيه`, meta: srcLine(g, NOW) },
    { label: 'سعر الشراء (اللي بتبيع بيه الجرام)', value: `${R.int(g.buy)} جنيه`, meta: srcLine(g, NOW) },
    { label: 'التغير اليوم', value: g.change || '—', meta: 'كما يعلنه المصدر' },
  ] : [];
  const others = ['24', '21', '18'].filter((x) => x !== k);
  const body = `
<h1>${h1}</h1>
<p class="lead">جرام الذهب عيار ${k} بـ <strong>${v} جنيه</strong> سعر بيع و${g ? R.int(g.buy) : '—'} جنيه سعر شراء، حسب ${g ? g.source.name : 'المصدر'}${g ? ` (وقت القراءة: ${R.arStamp(g.read_at)})` : ''}. السعر للجرام الخام من غير مصنعية أو دمغة.</p>
${pageStamp(NOW)}
<div class="grid two">
${g ? card({ cls: 'gold', title: `جرام الذهب عيار ${k}`, value: R.int(g.sell), sub: `شراء ${R.int(g.buy)} جنيه${g.change ? ` · التغير ${g.change}` : ''}`, srcName: g.source.name, srcUrl: g.source.url, readAt: g.read_at, live: g.live, ageH: R.ageHours(g.read_at, NOW) }) : ''}
</div>
<h2>سعر جرام الذهب عيار ${k} النهاردة</h2>
${priceTable(rows)}
${g && !g.live ? note('المصدر لم يستجب في آخر قراءة، فالرقم المعروض هو آخر رقم صحيح مسجّل مع وقته، وليس سعرًا لحظيًا.', true) : ''}
<h2>الفرق بين سعر البيع وسعر الشراء</h2>
<p>سعر البيع هو اللي بتدفعه لما تشتري جرام ذهب من الصاغة. سعر الشراء هو اللي بياخده منك المحل لما تبيع ذهبك. الفرق بينهم هو هامش السوق، وبيظهر في التغير صعودًا أو هبوطًا.</p>
<h2>المصنعية والدمغة</h2>
<p>الأرقام فوق للجرام الخام. المشغولات بيُضاف عليها مصنعية ودمغة، وبالتالي سعر القطعة في المحل أعلى من وزنها × سعر الجرام. السبائك والجنيهات عادة مصنعيتها أقل.</p>
<h2>عيارات تانية</h2>
${links(others.map((x) => ({ href: `/gold-${x}.html`, label: `سعر الذهب عيار ${x}`, small: P['gold' + x] ? `${R.int(P['gold' + x].sell)} جنيه للجرام` : '' })).concat([
    { href: '/sources.html', label: 'مصدر سعر الذهب', small: 'آي صاغة ووقت القراءة' },
    { href: '/', label: 'كل الأسعار', small: 'الدولار والفراخ والبيض' },
  ]))}
`;
  const desc = `سعر جرام الذهب عيار ${k} النهاردة ${D}: ${v} جنيه سعر بيع و${g ? R.int(g.buy) : '—'} جنيه سعر شراء، من ${g ? g.source.name : 'المصدر'} مع وقت القراءة.`;
  const schema = [
    R.webPageSchema({ title, desc, slug, modified: R.iso(NOW), name: title }),
    g ? R.priceSchema({ name: `جرام الذهب عيار ${k} في مصر`, slug, modified: R.iso(g.read_at), price: g.sell, source: g.source, unitText: 'جرام' }) : null,
    R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: `الذهب عيار ${k}`, href: slug }]),
  ].filter(Boolean);
  return page(slug, R.shell({ title: `${title} | ${R.SITE.name}`, desc, slug, navLabel: k === '21' ? 'الذهب 21' : k === '24' ? 'الذهب 24' : '', body, schema }), { title: `الذهب عيار ${k}`, href: slug, priority: '0.9' });
}

// ---------- poultry & eggs ----------
function poultryPage() {
  const items = [['chicken_white', 'الفراخ البيضاء'], ['sasso', 'فراخ ساسو'], ['mothers', 'الأمهات'], ['baladi', 'البلدي'], ['eggs_white', 'بيض أبيض — طبق 30 بيضة'], ['eggs_red', 'بيض أحمر — طبق 30 بيضة']];
  const rows = items.map(([key, label]) => {
    const it = M[key];
    if (!it) return '';
    const farm = it.farm ? (it.farm.value ? R.int(it.farm.value) : rng(it.farm.low, it.farm.high)) : '—';
    const shop = it.shop ? `${R.int(it.shop.avg)} <span class="num">(${R.int(it.shop.low)}–${R.int(it.shop.high)})</span>` : '—';
    return `<tr><td>${label}</td><td class="n">${farm}</td><td class="n">${shop}</td></tr>`;
  }).join('');
  const v = ch && ch.farm ? R.int(ch.farm.value) : '—';
  const title = `أسعار الدواجن والبيض اليوم ${D}.. الفراخ البيضاء ${v} جنيه`;
  const body = `
<h1>أسعار الدواجن والبيض اليوم ${D}</h1>
<p class="lead">سعر كيلو الفراخ البيضاء النهاردة <strong>${v} جنيه</strong> من المزرعة${ch && ch.shop ? ` و${R.int(ch.shop.avg)} جنيه في المحل` : ''}، وطبق البيض الأبيض${ew ? ` ${R.int(ew.shop.avg)} جنيه` : ''}. الأرقام من بورصتي الدواجن المذكورتين تحت، مع وقت قراءة كل واحدة.</p>
${pageStamp(NOW)}
<div class="grid two">
${ch ? card({ title: 'كيلو الفراخ البيضاء', value: R.int(ch.farm.value), sub: `من المزرعة${ch.farm.announced ? ` (المعلن ${R.int(ch.farm.announced)})` : ''}${ch.shop ? ` · في المحل ${R.int(ch.shop.avg)} جنيه` : ''}`, srcName: ch.farm.source.name, srcUrl: ch.farm.source.url, readAt: ch.farm.read_at, live: ch.farm.live, ageH: R.ageHours(ch.farm.read_at, NOW) }) : ''}
${ew ? card({ title: 'طبق البيض الأبيض 30 بيضة', value: R.int(ew.shop.avg), sub: `في المحل ${rng(ew.shop.low, ew.shop.high)} جنيه · المزرعة ${rng(ew.farm.low, ew.farm.high)}`, srcName: ew.shop.source.name, srcUrl: ew.shop.source.url, readAt: ew.shop.read_at, live: ew.shop.live, ageH: R.ageHours(ew.shop.read_at, NOW) }) : ''}
${er ? card({ title: 'طبق البيض الأحمر 30 بيضة', value: R.int(er.shop.avg), sub: `في المحل ${rng(er.shop.low, er.shop.high)} جنيه · المزرعة ${rng(er.farm.low, er.farm.high)}`, srcName: er.shop.source.name, srcUrl: er.shop.source.url, readAt: er.shop.read_at, live: er.shop.live, ageH: R.ageHours(er.shop.read_at, NOW) }) : ''}
</div>
<h2>أسعار الدواجن والبيض اليوم — سعر المزرعة وسعر المحل</h2>
<table class="prices">
<tr><th>الصنف</th><th>سعر المزرعة (جنيه)</th><th>سعر المحل — متوسط (أقل–أعلى)</th></tr>
${rows}
</table>
<p class="stamp">سعر المزرعة من ${ch && ch.farm ? `<a href="${ch.farm.source.url}" target="_blank" rel="nofollow noopener">${ch.farm.source.name}</a> — قراءة ${R.arStamp(ch.farm.read_at)}` : '—'} · سعر المحل من ${ch && ch.shop ? `<a href="${ch.shop.source.url}" target="_blank" rel="nofollow noopener">${ch.shop.source.name}</a> — قراءة ${R.arStamp(ch.shop.read_at)}` : '—'}</p>
<h2>سعر كيلو الفراخ البيضاء النهاردة</h2>
<p>الفراخ البيضاء هي الأكثر استهلاكًا في مصر، ودورة تربيتها قصيرة (حوالي 35–40 يوم)، وعلشان كده سعرها بيتحرك أسرع من غيرها. الرقم اللي بتشوفه في المحل أعلى من سعر المزرعة لأن بينهم الذبح والتجهيز والنقل وهامش التاجر.</p>
<h2>الفرق بين سعر المزرعة وسعر المحل</h2>
<p>سعر المزرعة هو سعر الكيلو الحي تسليم أرض المزرعة، وهو الرقم اللي بتعلنه بورصة الدواجن يوميًا. سعر المحل هو اللي بتدفعه كمستهلك بعد الذبح والتجهيز، وبيختلف من محافظة لمحافظة ومن محل لمحل.</p>
<h2>البيض</h2>
<p>سعر طبق البيض (30 بيضة) بيتحدد في بورصة البيض يوميًا، والبيض الأحمر أغلى من الأبيض عادة لأن سلالاته أكبر حجمًا وأقل في عدد البيض. الأرقام فوق للطبق كامل، مش للبيضة.</p>
${ch && (!ch.farm.live || (ch.shop && !ch.shop.live)) ? note('مصدر واحد على الأقل لم يستجب في آخر قراءة، فالأرقام الخاصة به هي آخر رقم صحيح مسجّل مع وقته وليست لحظية.', true) : ''}
<h2>أسعار تانية</h2>
${links([
    { href: '/gold-21.html', label: 'سعر الذهب عيار 21', small: `${g21Txt} جنيه` },
    { href: '/dollar.html', label: 'سعر الدولار النهاردة', small: `${usdTxt} جنيه` },
    { href: '/sources.html', label: 'المصادر', small: 'وقت آخر قراءة' },
  ])}
`;
  const desc = `أسعار الدواجن والبيض اليوم ${D}: الفراخ البيضاء ${v} جنيه من المزرعة، والساسو والبلدي والأمهات، وطبق البيض الأبيض والأحمر، بسعر المزرعة وسعر المحل مع وقت القراءة.`;
  const schema = [
    R.webPageSchema({ title, desc, slug: '/poultry.html', modified: R.iso(NOW), name: title }),
    ch && ch.farm ? R.priceSchema({ name: 'كيلو الفراخ البيضاء في مصر', slug: '/poultry.html', modified: R.iso(ch.farm.read_at), price: ch.farm.value, source: ch.farm.source, unitText: 'كيلو' }) : null,
    ew && ew.shop ? R.priceSchema({ name: 'طبق البيض الأبيض 30 بيضة', slug: '/poultry.html', modified: R.iso(ew.shop.read_at), price: ew.shop.avg, source: ew.shop.source, unitText: 'طبق' }) : null,
    R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: 'الدواجن والبيض', href: '/poultry.html' }]),
  ].filter(Boolean);
  return page('/poultry.html', R.shell({ title: `${title} | ${R.SITE.name}`, desc, slug: '/poultry.html', navLabel: 'الدواجن والبيض', body, schema }), { title: 'الدواجن والبيض', href: '/poultry.html', priority: '0.9' });
}

// ---------- sources ----------
function sourcesPage() {
  const rows = [
    ['الدولار (سعر السوق)', P.usd], ['اليورو (سعر السوق)', P.eur],
    ['الدولار (البنك المركزي)', P.usd_cbe], ['اليورو (البنك المركزي)', P.eur_cbe],
    ['الذهب عيار 21', P.gold21], ['الذهب عيار 24', P.gold24], ['الذهب عيار 18', P.gold18],
  ].filter(([, v]) => v).map(([label, v]) => `<tr><td>${label}</td><td><a href="${v.source.url}" target="_blank" rel="nofollow noopener">${v.source.name}</a></td><td><time datetime="${R.iso(v.read_at)}">${R.arStamp(v.read_at)}</time></td><td>${R.badge(v.live, R.ageHours(v.read_at, NOW))}</td></tr>`).join('');
  const farm = ch && ch.farm, shop = ch && ch.shop, egs = ew && ew.shop;
  const rows2 = [['الدواجن (سعر المزرعة)', farm], ['الدواجن (سعر المحل)', shop], ['البيض (سعر المحل)', egs], ['موبايلات سامسونج', PH && { source: PH.source, read_at: PH.read_at, live: PH.live }]].filter(([, v]) => v).map(([label, v]) => `<tr><td>${label}</td><td><a href="${v.source.url}" target="_blank" rel="nofollow noopener">${v.source.name}</a></td><td><time datetime="${R.iso(v.read_at)}">${R.arStamp(v.read_at)}</time></td><td>${R.badge(v.live, R.ageHours(v.read_at, NOW))}</td></tr>`).join('');
  const title = `المصادر ومنهجية تحديث الأسعار | ${R.SITE.name}`;
  const desc = 'من أين تأتي أسعار الدولار والذهب والدواجن والبيض في هذه الصفحة، ووقت آخر قراءة لكل مصدر، وما يحدث لو وقع مصدر.';
  const body = `
<h1>المصادر ومنهجية التحديث</h1>
<p class="lead">كل رقم في الموقع منقول كما هو من مصدر معلن، ووقت قراءته مكتوب جنبه. مفيش رقم محسوب أو مقدّر في أي صفحة.</p>
${pageStamp(NOW)}
<h2>أسعار العملات والذهب</h2>
<table class="prices"><tr><th>البند</th><th>المصدر</th><th>آخر قراءة</th><th>الحالة</th></tr>${rows}</table>
<h2>أسعار الدواجن والبيض</h2>
<table class="prices"><tr><th>البند</th><th>المصدر</th><th>آخر قراءة</th><th>الحالة</th></tr>${rows2}</table>
<h2>إزاي بنحدّث</h2>
<p>سكربت بيقرأ صفحات المصادر نفسها كل 15 دقيقة ويبني الصفحات من جديد. لو المصدر رجّع رقم، بيتكتب مع وقت القراءة. لو المصدر وقع أو الصفحة اتغيرت، السكربت بيحتفظ بآخر رقم صحيح مع وقته الأصلي ويكتب إنه غير مباشر، ومبيحسبش ولا يقدّر رقم من عنده.</p>
<h2>مصادر اتجربت ومستخدمتش</h2>
<p>بعض المواقع بتعرض أسعار ذهب لكن الصفحة اللي بتظهر للزائر قديمة أو متخزنة من أيام، وموقع تاني رفض الطلب. علشان كده مش بنستخدمها، لأن سعر ذهب غلط أسوأ من مفيش سعر.</p>
<h2>تنبيه</h2>
<p>الأسعار استرشادية. سعر الصاغة والمحل بيختلف حسب المصنعية والمحافظة والكمية. الموقع مستقل ومش تابع لأي جهة، وبيستخدم بيانات عامة منشورة على المواقع المذكورة.</p>
`;
  const schema = [R.webPageSchema({ title, desc, slug: '/sources.html', modified: R.iso(NOW), name: 'المصادر ومنهجية التحديث' }), R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: 'المصادر', href: '/sources.html' }])];
  return page('/sources.html', R.shell({ title, desc, slug: '/sources.html', navLabel: 'المصادر', body, schema }), { title: 'المصادر', href: '/sources.html', priority: '0.5' });
}

// ---------- 404 ----------
function notFound() {
  const body = `<h1>الصفحة غير موجودة</h1><p class="lead">الرابط اللي فتحته مش موجود. جرّب من الرئيسية.</p>${links([{ href: '/', label: 'الرئيسية', small: 'كل الأسعار' }, { href: '/sources.html', label: 'المصادر', small: 'منهجية التحديث' }])}`;
  return `<h1>الصفحة غير موجودة</h1>`;
}


// ---------- mobiles ----------
function mobilesPage() {
  if (!PH || !PH.items || !PH.items.length) return null;
  const items = [...PH.items].sort((a, b) => a.price - b.price);
  const low = items[0], high = items[items.length - 1];
  const live = PH.live;
  const title = `أسعار موبايلات سامسونج في مصر ${D}.. من ${R.int(low.price)} جنيه`;
  const rows = items.map((p) => `<tr>
<td>${p.name}</td>
<td class="n"><strong>${R.int(p.price)}</strong> جنيه</td>
<td>${PH.source.name}</td>
<td><time datetime="${R.iso(PH.read_at)}">${R.arStamp(PH.read_at)}</time></td>
<td><a class="buy" href="${p.url}" target="_blank" rel="nofollow noopener">صفحة المنتج</a></td>
</tr>`).join('');
  const body = `
<h1>أسعار موبايلات سامسونج في مصر ${D}</h1>
<p class="lead">أرخص موبايل على متجر سامسونج مصر النهاردة <strong>${low.name}</strong> بـ <strong>${R.int(low.price)} جنيه</strong>، وأغلى واحد <strong>${high.name}</strong> بـ ${R.int(high.price)} جنيه. الأرقام دي أسعار متجر سامسونج الرسمي، وكل سطر جنبه وقت القراءة ولينك صفحة المنتج.</p>
${pageStamp(NOW)}
${!live ? note('متجر سامسونج لم يستجب في آخر قراءة، فالأرقام المعروضة هي آخر أسعار صحيحة مسجّلة مع وقتها، وليست أسعارًا لحظية.', true) : ''}
<div class="grid two">
${card({ title: 'أرخص موبايل', value: R.int(low.price), sub: low.name, srcName: PH.source.name, srcUrl: PH.source.url, readAt: PH.read_at, live, ageH: R.ageHours(PH.read_at, NOW) })}
${card({ title: 'أغلى موبايل', value: R.int(high.price), sub: high.name, srcName: PH.source.name, srcUrl: PH.source.url, readAt: PH.read_at, live, ageH: R.ageHours(PH.read_at, NOW) })}
</div>
<h2>أسعار الموبايلات على متجر سامسونج مصر</h2>
<table class="prices">
<tr><th>الموديل</th><th>السعر</th><th>المتجر</th><th>وقت القراءة</th><th>المنتج</th></tr>
${rows}
</table>
<p class="stamp">المصدر: <a href="${PH.source.url}" target="_blank" rel="nofollow noopener">${PH.source.name}</a> · وقت القراءة: <time datetime="${R.iso(PH.read_at)}">${R.arStamp(PH.read_at)}</time></p>
${note('الأسعار دي من متجر سامسونج مصر الرسمي بس. مش مقارنة بين متاجر، ومفيش سعر من متجر تاني على الصفحة دي. السعر النهائي عند الشراء هو اللي يظهر في صفحة المنتج، وممكن يختلف لو فيه عرض أو تقسيط.')}
<h2>قبل ما تشتري</h2>
<p>السعر اللي فوق سعر الجهاز على المتجر الرسمي، ومش شامل أي عرض تقسيط أو كوبون. اضغط على «صفحة المنتج» تشوف السعر الحالي والمواصفات والمخزون عند سامسونج نفسها.</p>
<h2>صفحات تانية</h2>
${links([
    { href: '/', label: 'الرئيسية', small: 'الدولار والذهب والدواجن' },
    { href: '/dollar.html', label: 'سعر الدولار النهاردة', small: `${usdTxt} جنيه` },
    { href: '/gold-21.html', label: 'سعر الذهب عيار 21', small: `${g21Txt} جنيه` },
    { href: '/sources.html', label: 'المصادر', small: 'وقت آخر قراءة' },
  ])}
`;
  const desc = `أسعار موبايلات سامسونج في مصر ${D}: ${items.length} موديل بسعر المتجر الرسمي، من ${R.int(low.price)} جنيه لـ ${low.name}. كل سعر مع وقت قراءته ولينك المنتج.`;
  const schema = [
    R.webPageSchema({ title, desc, slug: '/mobiles.html', modified: R.iso(NOW), name: title }),
    {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: 'أسعار موبايلات سامسونج في مصر',
      numberOfItems: items.length,
      itemListElement: items.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Product',
          name: p.name,
          url: p.url,
          offers: { '@type': 'Offer', price: String(p.price), priceCurrency: 'EGP', availability: 'https://schema.org/InStock', seller: { '@type': 'Organization', name: PH.source.name, url: PH.source.url } },
        },
      })),
    },
    R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: 'الموبايلات', href: '/mobiles.html' }]),
  ];
  return page('/mobiles.html', R.shell({ title: `${title} | ${R.SITE.name}`, desc, slug: '/mobiles.html', navLabel: 'الموبايلات', body, schema }), { title: 'الموبايلات', href: '/mobiles.html', priority: '0.8' });
}

// ---------- write ----------
homePage();
fxPage({ slug: '/dollar.html', base: 'USD', key: 'usd', cbe: 'usd_cbe', name: 'الدولار الأمريكي', short: 'دولار', phrase: 'سعر الدولار النهاردة', nav: 'الدولار' });
fxPage({ slug: '/euro.html', base: 'EUR', key: 'eur', cbe: 'eur_cbe', name: 'اليورو', short: 'يورو', phrase: 'سعر اليورو النهاردة', nav: '' });
goldPage('21'); goldPage('24'); goldPage('18');
poultryPage(); mobilesPage(); sourcesPage();


fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, 'assets'), { recursive: true });
fs.mkdirSync(path.join(OUT, 'data'), { recursive: true });

// Rewrite root-absolute links to relative ones so the same build works at a
// domain root (surge) and under a project subpath (GitHub Pages).
function relativize(html) {
  return html
    .replace(/href="\/([^"]*)"/g, (m, p) => `href="${p || 'index.html'}"`)
    .replace(/src="\/([^"]*)"/g, (m, p) => `src="${p}"`);
}
for (const p of allPages) {
  const file = p.slug === '/' ? path.join(OUT, 'index.html') : path.join(OUT, p.slug.replace(/^\//, ''));
  fs.writeFileSync(file, relativize(p.html));
}

// 404
const nfBody = `<h1>الصفحة غير موجودة</h1>
<p class="lead">الرابط اللي فتحته مش موجود. الأسعار الحالية على الرئيسية.</p>
${links([{ href: '/', label: 'الرئيسية', small: 'كل الأسعار' }, { href: '/sources.html', label: 'المصادر', small: 'منهجية التحديث' }])}`;
fs.writeFileSync(path.join(OUT, '404.html'), relativize(R.shell({ title: `الصفحة غير موجودة | ${R.SITE.name}`, desc: 'الصفحة غير موجودة.', slug: '/404.html', body: nfBody })));

// assets
fs.copyFileSync(path.join(ROOT, 'src', 'style.css'), path.join(OUT, 'assets', 'style.css'));
fs.copyFileSync(path.join(ROOT, 'src', 'app.js'), path.join(OUT, 'assets', 'app.js'));
if (fs.existsSync(path.join(ROOT, 'src', 'og.png'))) fs.copyFileSync(path.join(ROOT, 'src', 'og.png'), path.join(OUT, 'assets', 'og.png'));
fs.writeFileSync(path.join(OUT, 'assets', 'favicon.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#0e7c66"/><path d="M18 42l9-20 9 20M22 35h10" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="45" cy="24" r="4" fill="#e9c46a"/></svg>`);

// machine readable copy of what the page shows
fs.writeFileSync(path.join(OUT, 'data', 'prices.json'), JSON.stringify({ site: R.SITE.url, generated_at: NOW, prices: P, markets: M, phones: PH }, null, 2));

// sitemap + robots
const urls = allPages.map((p) => `  <url><loc>${R.SITE.url}${p.slug === '/' ? '/' : p.slug}</loc><lastmod>${R.iso(NOW).slice(0, 10)}</lastmod><changefreq>hourly</changefreq><priority>${p.priority}</priority></url>`).join('\n');
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${R.SITE.url}/sitemap.xml\n`);
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');

console.log(`built ${allPages.length + 1} pages into ${OUT} at ${NOW}`);
for (const p of allPages) console.log('  ', p.slug);

// Bank pages: certificates, personal loans, published interest rates.
// Every number here is copied from the bank's own page (see data/finance.json).
import fs from 'node:fs';
import path from 'node:path';
import * as R from './render.mjs';
import { note, links, pageStamp } from './components.mjs';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
export const F = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'finance.json'), 'utf8'));

const DISCLAIMER = 'المحتوى ده معلومات فقط وليس نصيحة مالية أو استثمارية. الشروط والأسعار بتتغير، والرقم النهائي هو اللي البنك يقوله لك في الفرع أو على موقعه يوم التعاقد.';

function bankBlock(bank, kind) {
  const url = kind === 'cert' ? bank.certificates_url : bank.loans_url;
  return `<p class="stamp">المصدر: <a href="${url}" target="_blank" rel="nofollow noopener">${bank.name}</a> · وقت القراءة: <time datetime="${R.iso(bank.read_at)}">${R.arStamp(bank.read_at)}</time></p>`;
}

function certTable(bank) {
  const rows = bank.certificates.map((c) => `<tr><td>${c.name}</td><td>${c.tenor}</td><td>${c.payout}</td><td class="n"><strong>${c.rate}</strong></td><td>${c.min}</td></tr>`).join('');
  return `<table class="prices"><tr><th>الشهادة</th><th>المدة</th><th>دورية العائد</th><th>سعر العائد</th><th>الحد الأدنى</th></tr>${rows}</table>`;
}

function loanTable(bank) {
  const rows = bank.loans.map((l) => `<tr><td>${l.segment}</td><td class="n">${l.rate}</td><td>${l.max}</td><td>${l.tenor}</td></tr>`).join('');
  return `<table class="prices"><tr><th>الشريحة</th><th>سعر الفائدة</th><th>أقصى مبلغ</th><th>المدة</th></tr>${rows}</table>`;
}

function notShown() {
  return `<h2>بنوك لم تظهر هنا</h2>
<p>البنك اللي صفحته مش مقروءة مش بنحط أرقامه، ومبنقدّرش رقم بدالها.</p>
<ul class="miss">${F.not_shown.map((b) => `<li><strong>${b.bank}:</strong> ${b.why}</li>`).join('')}</ul>`;
}

export function certificatesPage(NOW, D) {
  const top = '20.50%';
  const bank = F.banks[0];
  const title = `شهادات البنوك في مصر ${D}.. أعلى فائدة ${top}`;
  const desc = `أسعار شهادات الادخار في البنوك المصرية ${D}: ${bank.name} تنشر عائدًا يصل إلى ${top} سنويًا. الأرقام من صفحة البنك نفسها مع وقت القراءة.`;
  const body = `
<h1>شهادات البنوك في مصر ${D}</h1>
<p class="lead">أعلى عائد منشور على صفحة بنك قرأناه النهاردة <strong>${top}</strong> سنويًا (شهادة بريمو المرتبطة بسعر الكوريدور من ${bank.name})، وأعلى عائد ثابت <strong>19.50%</strong> سنويًا لشهادة 3 سنوات بدورية صرف سنوية. الأرقام منقولة من صفحة البنك، ومكتوب تحت الجدول وقت قراءتها.</p>
${pageStamp(NOW)}
<h2>شهادات ${bank.name}</h2>
${certTable(bank)}
${bankBlock(bank, 'cert')}
<h2>الاسترداد قبل الميعاد</h2>
<p>الشهادة قابلة للاسترداد بعد 6 أشهر من تاريخ الإصدار، بس بسعر استرداد أقل من العائد المعلن. الجدول اللي نشره البنك:</p>
<table class="prices"><tr><th>الشهادة</th><th>سعر الاسترداد كما نشره البنك</th></tr>${bank.certificates.slice(0, 3).map((c) => `<tr><td>${c.name} ${c.tenor} ${c.payout}</td><td>${c.redemption}</td></tr>`).join('')}</table>
${note(DISCLAIMER)}
${notShown()}
<h2>صفحات تانية</h2>
${links([
    { href: 'interest-rates.html', label: 'أسعار الفائدة في البنوك المصرية', small: 'كل منتج بسعره' },
    { href: 'loans.html', label: 'أفضل قرض شخصي في مصر', small: 'الفائدة والشروط' },
    { href: 'index.html', label: 'الرئيسية', small: 'الدولار والذهب والدواجن' },
  ])}
`;
  const schema = [
    R.webPageSchema({ title, desc, slug: '/certificates.html', modified: R.iso(F.checked_at), name: title }),
    R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: 'شهادات البنوك', href: '/certificates.html' }]),
  ];
  return { slug: '/certificates.html', navLabel: 'البنوك', priority: '0.8', title: 'شهادات البنوك',
    html: R.shell({ title: `${title} | ${R.SITE.name}`, desc, slug: '/certificates.html', navLabel: 'البنوك', body, schema }) };
}

export function loansPage(NOW, D) {
  const bank = F.banks[0];
  const title = `أفضل قرض شخصي في مصر ${D}.. فائدة تبدأ من 22%`;
  const desc = `شروط وأسعار القروض الشخصية في البنوك المصرية ${D}: ${bank.name} تنشر فائدة من 22% متناقصة سنويًا، ومبلغًا يصل إلى 2 مليون جنيه. الأرقام من صفحة البنك مع وقت القراءة.`;
  const body = `
<h1>أفضل قرض شخصي في مصر ${D}</h1>
<p class="lead">البنك اللي قرينا صفحته النهاردة ينشر فائدة تبدأ من <strong>22%</strong> متناقصة سنويًا لأصحاب المعاشات والقطاع الخاص، ومن <strong>22.5%</strong> لموظفي الحكومة والقطاع العام، وبمبلغ يصل إلى <strong>2 مليون جنيه</strong>. الصفحة مش ترتيب «أفضل» بين البنوك، لأن باقي البنوك صفحاتها مش مقروءة عندنا، واللي مش مقروء مش بنحط له رقم.</p>
${pageStamp(NOW)}
<h2>أسعار وشروط ${bank.name}</h2>
${loanTable(bank)}
${bankBlock(bank, 'loans')}
<h2>تفاصيل الشروط</h2>
<table class="prices"><tr><th>الشريحة</th><th>السن</th><th>الحد الأدنى للدخل</th></tr>${bank.loans.map((l) => `<tr><td>${l.segment}</td><td>${l.age}</td><td>${l.income}</td></tr>`).join('')}</table>
<h2>حاجات لازم تعرفها قبل التوقيع</h2>
<p>الفائدة المعلنة «متناقصة» يعني بتتحسب على الرصيد المتبقي، مش على المبلغ كله، فالرقم الفعلي اللي هتدفعه بيعتمد على الجدول الزمني. اسأل كمان عن المصاريف الإدارية وتأمين الحياة على القرض وعمولة السداد المعجل، لأنها بتزود التكلفة فوق الفائدة.</p>
${note(DISCLAIMER)}
${notShown()}
<h2>صفحات تانية</h2>
${links([
    { href: 'certificates.html', label: 'شهادات البنوك في مصر', small: 'أعلى عائد منشور' },
    { href: 'interest-rates.html', label: 'أسعار الفائدة في البنوك', small: 'كل منتج بسعره' },
    { href: 'index.html', label: 'الرئيسية', small: 'الدولار والذهب' },
  ])}
`;
  const schema = [
    R.webPageSchema({ title, desc, slug: '/loans.html', modified: R.iso(F.checked_at), name: title }),
    R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: 'قرض شخصي', href: '/loans.html' }]),
  ];
  return { slug: '/loans.html', navLabel: 'البنوك', priority: '0.8', title: 'قرض شخصي',
    html: R.shell({ title: `${title} | ${R.SITE.name}`, desc, slug: '/loans.html', navLabel: 'البنوك', body, schema }) };
}

export function ratesPage(NOW, D) {
  const bank = F.banks[0];
  const title = `أسعار الفائدة في البنوك المصرية ${D}.. حتى 20.50%`;
  const desc = `أسعار الفائدة المنشورة على صفحات البنوك المصرية ${D}: عوائد شهادات الادخار وفوائد القروض الشخصية، لكل بنك رقمه ومصدره ووقت قراءته.`;
  const certRows = bank.certificates.map((c) => `<tr><td>${bank.name}</td><td>${c.name} ${c.tenor} · ${c.payout}</td><td class="n"><strong>${c.rate}</strong></td></tr>`).join('');
  const loanRows = bank.loans.map((l) => `<tr><td>${bank.name}</td><td>قرض شخصي · ${l.segment}</td><td class="n"><strong>${l.rate}</strong></td></tr>`).join('');
  const body = `
<h1>أسعار الفائدة في البنوك المصرية ${D}</h1>
<p class="lead">أعلى عائد شهادة منشور على صفحة بنك قرأناه النهاردة <strong>20.50%</strong> سنويًا، وأقل سعر فائدة منشور لقرض شخصي <strong>22%</strong> متناقصة سنويًا. كل رقم جنبه اسم البنك، ومفيش متوسطات ولا تقديرات.</p>
${pageStamp(NOW)}
<h2>عوائد الشهادات</h2>
<table class="prices"><tr><th>البنك</th><th>المنتج</th><th>سعر العائد</th></tr>${certRows}</table>
<h2>فوائد القروض الشخصية</h2>
<table class="prices"><tr><th>البنك</th><th>المنتج</th><th>سعر الفائدة</th></tr>${loanRows}</table>
<p class="stamp">المصدر: <a href="${bank.certificates_url}" target="_blank" rel="nofollow noopener">صفحة شهادات ${bank.name}</a> و<a href="${bank.loans_url}" target="_blank" rel="nofollow noopener">صفحة قروضه</a> · وقت القراءة: <time datetime="${R.iso(bank.read_at)}">${R.arStamp(bank.read_at)}</time></p>
<h2>سعر الفائدة الأساسي في مصر</h2>
<p>أسعار الفائدة في السوق بتتحرك مع قرارات لجنة السياسة النقدية في البنك المركزي المصري، وبتنعكس على عوائد الشهادات وفوائد القروض بعدها. صفحة البنك المركزي الخاصة بأسعار الفائدة رجعت خطأ 404 على العنوان اللي جرّبناه، فمش بنعرض رقم رسمي للكوريدور لحد ما نقدر نقراه من مصدره.</p>
${note(DISCLAIMER)}
${notShown()}
<h2>صفحات تانية</h2>
${links([
    { href: 'certificates.html', label: 'شهادات البنوك في مصر', small: 'جدول الشهادات كامل' },
    { href: 'loans.html', label: 'أفضل قرض شخصي في مصر', small: 'الشروط والحدود' },
    { href: 'index.html', label: 'الرئيسية', small: 'الدولار والذهب' },
  ])}
`;
  const schema = [
    R.webPageSchema({ title, desc, slug: '/interest-rates.html', modified: R.iso(F.checked_at), name: title }),
    R.breadcrumbs([{ name: 'الرئيسية', href: '/' }, { name: 'أسعار الفائدة', href: '/interest-rates.html' }]),
  ];
  return { slug: '/interest-rates.html', navLabel: 'البنوك', priority: '0.8', title: 'أسعار الفائدة',
    html: R.shell({ title: `${title} | ${R.SITE.name}`, desc, slug: '/interest-rates.html', navLabel: 'البنوك', body, schema }) };
}

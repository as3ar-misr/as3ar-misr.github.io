// Fetch live prices from named public sources and merge into data/prices.json.
// On any source failure the previous value is kept and flagged live:false.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(new URL('..', import.meta.url).pathname);
const DATA = path.join(ROOT, 'data', 'prices.json');
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

const MONTHS = { 'يناير': 1, 'فبراير': 2, 'مارس': 3, 'أبريل': 4, 'ابريل': 4, 'مايو': 5, 'يونيو': 6, 'يوليو': 7, 'أغسطس': 8, 'اغسطس': 8, 'سبتمبر': 9, 'أكتوبر': 10, 'اكتوبر': 10, 'نوفمبر': 11, 'ديسمبر': 12 };
const EN_MONTHS = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, oct: 10, nov: 11, dec: 12 };

// Cairo is UTC+2 all year (Egypt reinstated DST in 2023, but the market data we read is
// local wall-clock; we store the wall-clock instant with an explicit +02:00 offset).
function cairoIso(y, mo, d, h, mi) {
  const p = (n) => String(n).padStart(2, '0');
  return `${y}-${p(mo)}-${p(d)}T${p(h)}:${p(mi)}:00+02:00`;
}

async function get(url, headers = {}) {
  const res = await fetch(url, { headers: { 'user-agent': UA, 'accept': 'text/html,application/json,*/*', 'accept-language': 'ar,en;q=0.9', ...headers }, redirect: 'follow' });
  if (!res.ok) throw new Error(`${url} -> HTTP ${res.status}`);
  return res.text();
}

function loadPrev() {
  try { return JSON.parse(fs.readFileSync(DATA, 'utf8')); } catch { return { prices: {} }; }
}

// ---- iSagha: Egyptian gold market (buy/sell per gram, karat 24/21/18) ----
function parseIsagha(html) {
  const out = {};
  const status = html.match(/board-status[^>]*>[\s\S]{0,400}?آخر تحديث\s*([^<]{4,40})</);
  let updated = null;
  if (status) {
    const m = status[1].trim().match(/(\d{1,2})\s+(\S+)\s+(\d{1,2}):(\d{2})\s*([صم])/);
    if (m) {
      const day = +m[1], mon = MONTHS[m[2]], hh = +m[3], mm = +m[4];
      let h24 = hh % 12 + (m[5] === 'م' ? 12 : 0);
      const nowY = new Date().getFullYear();
      if (mon) updated = cairoIso(nowY, mon, day, h24, mm);
    }
  }
  const rowRe = /data-testid="board-row"\s+data-unit="(24|21|18)"([\s\S]*?)<\/tr>/g;
  let m;
  while ((m = rowRe.exec(html))) {
    const unit = m[1], body = m[2];
    const buy = body.match(/data-testid="board-buy"[\s\S]*?data-testid="price-figure"[^>]*>([\d.,]+)</);
    const sell = body.match(/data-testid="board-sell"[\s\S]*?data-testid="price-figure"[^>]*>([\d.,]+)</);
    const chg = body.match(/data-testid="board-change"[^>]*data-direction="(\w+)"[^>]*>([^<]*)</);
    if (buy && sell) {
      out[unit] = {
        buy: Number(buy[1].replace(/,/g, '')),
        sell: Number(sell[1].replace(/,/g, '')),
        change: chg ? chg[2].replace('−', '-').trim() : null,
      };
    }
  }
  if (!out['21'] || !out['24'] || !out['18']) throw new Error('isagha: karat rows not found');
  return { rows: out, updated };
}


// ---- dwajn.net (بورصة الدواجن): farm-gate prices ----
function stripTags(html) {
  return html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/<!--[\s\S]*?-->/g, ' ').replace(/\s+/g, ' ');
}
function dwajnStamp(flat) {
  const m = flat.match(/آخر تحديث للأسعار:\s*(?:<[^>]*>\s*)?([^—<]{3,40})/);
  return m ? m[1].trim() : null;
}
function parseDwajnPoultry(html) {
  const out = {};
  const re = /<a href="\/poultry\/([a-z-]+)"[^>]*>([^<]+)<\/a><\/th><td[^>]*>([\s\S]{0,300}?)<\/td>/g;
  let m;
  while ((m = re.exec(html))) {
    const slug = m[1], label = m[2].trim(), cell = m[3];
    const bold = cell.match(/font-bold[^>]*>([\s\S]*?)<\/span>/);
    const priceText = (bold ? bold[1] : cell).replace(/<!--[\s\S]*?-->/g, ' ');
    const nums = [...priceText.matchAll(/([\d]+(?:\.[\d]+)?)/g)].map((x) => Number(x[1]));
    const announced = cell.match(/المعلن[\s\S]{0,40}?([\d]+(?:\.[\d]+)?)/);
    if (nums.length && !out[slug]) out[slug] = { label, value: nums[0], announced: announced ? Number(announced[1]) : null };
  }
  const flat = stripTags(html);
  return { rows: out, updated: dwajnStamp(flat) };
}
function parseDwajnEggs(html) {
  const out = {};
  const re = /<a href="\/eggs\/([a-z-]+)"[^>]*>([^<]+)<\/a><\/th><td[^>]*>([\s\S]{0,300}?)<\/td>/g;
  let m;
  while ((m = re.exec(html))) {
    const slug = m[1], label = m[2].trim(), cell = m[3];
    const bold = cell.match(/font-bold[^>]*>([\s\S]*?)<\/span>/);
    const priceText = (bold ? bold[1] : cell).replace(/<!--[\s\S]*?-->/g, ' ');
    const all = [...priceText.matchAll(/([\d]+(?:\.[\d]+)?)/g)].map((x) => Number(x[1]));
    if (all.length && !out[slug]) out[slug] = { label, low: Math.min(...all), high: Math.max(...all) };
  }
  return { rows: out, updated: dwajnStamp(stripTags(html)) };
}

// ---- meatmasr.com (بورصة لحوم مصر): shop prices, low/high/average ----
function mmRow(flat, label) {
  const esc = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(esc + '\\s*\\|?\\s*([\\d.,]+)\\s*ج\\.م\\s*\\|?\\s*([\\d.,]+)\\s*ج\\.م\\s*\\|?\\s*([\\d.,]+)');
  const m = flat.match(re);
  if (!m) return null;
  return { low: Number(m[1].replace(/,/g, '')), high: Number(m[2].replace(/,/g, '')), avg: Number(m[3].replace(/,/g, '')) };
}
function mmStamp(flat) {
  const m = flat.match(/تحديث\s*(?:<[^>]*>\s*)?(الأحد|الاثنين|الثلاثاء|الأربعاء|الخميس|الجمعة|السبت)[^|]{0,40}?الساعة\s*([\d:]+)\s*([صم])/);
  return m ? `${m[1]} ${m[2]} ${m[3]}` : null;
}

// ---- Central Bank of Egypt: official average market rate ----
function parseCbe(html) {
  const flat = html.replace(/\s+/g, ' ');
  const upd = flat.match(/Average Market Rate in EGP\s*(\d{1,2})\s+([A-Za-z]{3})\s+(\d{4})/);
  let updated = null;
  if (upd) {
    const mon = EN_MONTHS[upd[2].toLowerCase()];
    if (mon) updated = cairoIso(+upd[3], mon, +upd[1], 12, 0);
  }
  const grab = (label) => {
    const re = new RegExp(label + ' <\\/td> <td[^>]*>\\s*([\\d.]+)\\s*<\\/td> <td[^>]*>\\s*([\\d.]+)');
    const m = flat.match(re);
    return m ? { buy: Number(m[1]), sell: Number(m[2]) } : null;
  };
  const usd = grab('US Dollar');
  const eur = grab('Euro');
  if (!usd || !eur) throw new Error('cbe: rate rows not found');
  return { usd, eur, updated };
}

// ---- ExchangeRate-API (open access): market rate, refreshed daily ----
async function parseEr(base) {
  const raw = await get(`https://open.er-api.com/v6/latest/${base}`);
  const j = JSON.parse(raw);
  if (j.result !== 'success') throw new Error(`er-api ${base}: ${j.result}`);
  const egp = j.rates?.EGP;
  if (!egp) throw new Error(`er-api ${base}: no EGP`);
  return { value: egp, updated: new Date(j.time_last_update_unix * 1000).toISOString() };
}

const now = new Date().toISOString();
const prev = loadPrev();
const prices = prev.prices || {};
const log = [];

function put(key, entry, sourceName, sourceUrl) {
  prices[key] = { ...entry, currency: 'EGP', source: { name: sourceName, url: sourceUrl }, read_at: now, live: true };
  log.push(`ok   ${key} = ${entry.sell ?? entry.value} (${sourceName})`);
}
function fail(key, why) {
  if (prices[key]) {
    prices[key] = { ...prices[key], live: false, last_error: why, failed_at: now };
    log.push(`FAIL ${key}: ${why} -> keeping last known from ${prices[key].read_at}`);
  } else {
    log.push(`FAIL ${key}: ${why} -> no previous value, nothing to show`);
  }
}

// Gold
try {
  const html = await get('https://www.isagha.com');
  const { rows, updated } = parseIsagha(html);
  for (const k of ['24', '21', '18']) {
    put(`gold${k}`, { sell: rows[k].sell, buy: rows[k].buy, change: rows[k].change, source_updated: updated },
      'آي صاغة (iSagha)', 'https://market.isagha.com/prices');
  }
} catch (e) { for (const k of ['24', '21', '18']) fail(`gold${k}`, e.message); }

// Official CBE rates
try {
  const html = await get('https://www.cbe.org.eg/en/economic-research/statistics/exchange-rates');
  const { usd, eur, updated } = parseCbe(html);
  put('usd_cbe', { buy: usd.buy, sell: usd.sell, source_updated: updated }, 'البنك المركزي المصري', 'https://www.cbe.org.eg/en/economic-research/statistics/exchange-rates');
  put('eur_cbe', { buy: eur.buy, sell: eur.sell, source_updated: updated }, 'البنك المركزي المصري', 'https://www.cbe.org.eg/en/economic-research/statistics/exchange-rates');
} catch (e) { fail('usd_cbe', e.message); fail('eur_cbe', e.message); }

// Market rates
try {
  const usd = await parseEr('USD');
  put('usd', { value: usd.value, source_updated: usd.updated }, 'ExchangeRate-API', 'https://www.exchangerate-api.com/');
} catch (e) { fail('usd', e.message); }
try {
  const eur = await parseEr('EUR');
  put('eur', { value: eur.value, source_updated: eur.updated }, 'ExchangeRate-API', 'https://www.exchangerate-api.com/');
} catch (e) { fail('eur', e.message); }



// ---- Samsung Egypt official store: category pages with JSON-LD offers ----
const CATS = [
  { key: 'phones', url: 'https://www.samsung.com/eg/smartphones/all-smartphones/', heading: 'موبايلات سامسونج' },
  { key: 'tvs', url: 'https://www.samsung.com/eg/tvs/all-tvs/', heading: 'تلفزيونات سامسونج' },
  { key: 'washers', url: 'https://www.samsung.com/eg/washing-machines/all-washing-machines/', heading: 'غسالات سامسونج' },
];
function cleanName(n) {
  return String(n).replace(/&lrm;|&rlm;|&#x200e;|&#x200f;/g, '').replace(/\s+/g, ' ').trim();
}
function parseJsonLdProducts(html) {
  const blocks = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  const out = [];
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (o && typeof o === 'object') {
      if (o['@type'] === 'Product' && o.offers && o.offers.price) {
        const price = Number(o.offers.price);
        if (price > 0) out.push({ name: cleanName(o.name), price, currency: o.offers.priceCurrency || 'EGP', url: o.url || o.offers.url || '' });
      }
      Object.values(o).forEach(walk);
    }
  };
  for (const b of blocks) { try { walk(JSON.parse(b)); } catch { /* skip */ } }
  const seen = new Set();
  return out.filter((p) => p.name && p.url && !seen.has(p.url) && seen.add(p.url));
}
let catalog = prev.catalog || {};
for (const c of CATS) {
  const prevCat = catalog[c.key];
  try {
    const html = await get(c.url);
    const items = parseJsonLdProducts(html);
    if (!items.length) throw new Error('no offers in JSON-LD');
    catalog[c.key] = { heading: c.heading, read_at: now, live: true, source: { name: 'متجر سامسونج مصر', url: c.url }, items };
    console.log(`ok   ${c.key} = ${items.length} models (متجر سامسونج مصر)`);
  } catch (e) {
    if (prevCat && prevCat.items && prevCat.items.length) { catalog[c.key] = { ...prevCat, live: false, last_error: e.message }; console.log(`FAIL ${c.key}: ${e.message} -> keeping last known from ${prevCat.read_at}`); }
    else { catalog[c.key] = { heading: c.heading, read_at: now, live: false, source: { name: 'متجر سامسونج مصر', url: c.url }, items: [], last_error: e.message }; console.log(`FAIL ${c.key}: ${e.message} -> nothing to show`); }
  }
}

// ---- Poultry & eggs (two named sources: farm gate + shop) ----
const markets = prev.markets || {};
const mlog = [];
function ensure(key, label, unit) {
  if (!markets[key]) markets[key] = { label, unit };
  return markets[key];
}
function setPart(key, label, unit, part, data, sourceName, sourceUrl, stamp) {
  const item = ensure(key, label, unit);
  item[part] = { ...data, source: { name: sourceName, url: sourceUrl }, stamp: stamp || null, read_at: now, live: true };
  mlog.push(`ok   ${key}.${part} (${sourceName})`);
}
function failPart(key, part, why) {
  const item = markets[key];
  if (item && item[part]) { item[part].live = false; item[part].last_error = why; mlog.push(`FAIL ${key}.${part}: ${why} -> last known kept`); }
  else mlog.push(`FAIL ${key}.${part}: ${why} -> no previous value`);
}

const DWAJN = 'بورصة الدواجن (dwajn.net)';
const MM = 'بورصة لحوم مصر (meatmasr.com)';
const mapPoultry = { 'white-chicken': ['chicken_white', 'الفراخ البيضاء', 'كيلو'], 'sasso-chicken': ['sasso', 'فراخ ساسو', 'كيلو'], 'mothers-chicken': ['mothers', 'الأمهات', 'كيلو'], 'baladi-chicken': ['baladi', 'البلدي', 'كيلو'] };
const mapEggs = { 'white-eggs': ['eggs_white', 'بيض أبيض', 'طبق 30 بيضة'], 'red-eggs': ['eggs_red', 'بيض أحمر', 'طبق 30 بيضة'] };

try {
  const html = await get('https://dwajn.net/poultry');
  const { rows, updated } = parseDwajnPoultry(html);
  for (const [slug, [key, label, unit]] of Object.entries(mapPoultry)) {
    const r = rows[slug];
    if (!r) throw new Error(`dwajn: row ${slug} missing`);
    setPart(key, label, unit, 'farm', { value: r.value, announced: r.announced, low: null, high: null }, DWAJN, 'https://dwajn.net/poultry', updated);
  }
} catch (e) { for (const [key] of Object.values(mapPoultry)) failPart(key, 'farm', e.message); }

try {
  const html = await get('https://dwajn.net/eggs');
  const { rows, updated } = parseDwajnEggs(html);
  for (const [slug, [key, label, unit]] of Object.entries(mapEggs)) {
    const r = rows[slug];
    if (!r) throw new Error(`dwajn eggs: row ${slug} missing`);
    setPart(key, label, unit, 'farm', { value: null, announced: null, low: r.low, high: r.high }, DWAJN, 'https://dwajn.net/eggs', updated);
  }
} catch (e) { for (const [key] of Object.values(mapEggs)) failPart(key, 'farm', e.message); }

try {
  const flat = stripTags(await get('https://www.meatmasr.com/poultry/'));
  const stamp = mmStamp(flat);
  const rows = {
    chicken_white: mmRow(flat, 'الفراخ البيضاء (الكيلو)'),
    sasso: mmRow(flat, 'الفراخ الساسو (الكيلو)'),
    mothers: mmRow(flat, 'الفراخ الأمهات (الكيلو)'),
    baladi: mmRow(flat, 'الفراخ البلدي (الكيلو)'),
  };
  if (!rows.chicken_white) throw new Error('meatmasr: white chicken row missing');
  for (const [key, [label, unit]] of Object.values(mapPoultry)) {
    if (rows[key]) setPart(key, label, unit, 'shop', rows[key], MM, 'https://www.meatmasr.com/poultry/', stamp);
    else failPart(key, 'shop', 'meatmasr: row missing');
  }
} catch (e) { for (const [key] of Object.values(mapPoultry)) failPart(key, 'shop', e.message); }

try {
  const flat = stripTags(await get('https://www.meatmasr.com/eggs/'));
  const stamp = mmStamp(flat);
  const rows = { eggs_white: mmRow(flat, 'البيض الأبيض (الطبق)'), eggs_red: mmRow(flat, 'البيض الأحمر (الطبق)') };
  if (!rows.eggs_white) throw new Error('meatmasr eggs: white row missing');
  for (const [key, [label, unit]] of Object.values(mapEggs)) {
    if (rows[key]) setPart(key, label, unit, 'shop', rows[key], MM, 'https://www.meatmasr.com/eggs/', stamp);
    else failPart(key, 'shop', 'meatmasr eggs: row missing');
  }
} catch (e) { for (const [key] of Object.values(mapEggs)) failPart(key, 'shop', e.message); }


fs.writeFileSync(DATA, JSON.stringify({ generated_at: now, prices, markets, catalog }, null, 2));
console.log(log.join('\n'));
console.log(mlog.join('\n'));
console.log(`\nwrote ${DATA} at ${now}`);

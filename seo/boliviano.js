import paths from '../shared/bolivianoPaths.cjs';
import { copy } from './bolivianoCopy.js';
import { sourceObservationModel } from '../frontend/src/utils/sourceObservation.js';
import { officialRateModel } from '../frontend/src/utils/officialRate.js';
import { euroRateModel } from './euroRateSeo.js';

const base = 'https://www.boliviablue.com';
const langs = Object.keys(paths);
export const comparisonLanguage = path => langs.find(lang => paths[lang] === path);
const escape = s => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function bolivianoRates(raw, now = Date.now()) {
  // Platform names are only used when the recorded medians match this observation.
  const usd = sourceObservationModel(raw, now);
  const eur = euroRateModel(raw, now);
  const bcb = officialRateModel(raw, 'es', now);
  const today = new Date(now - 4 * 3600000).toISOString().slice(0, 10);
  const rates = {};
  if (usd.observedAt && Date.parse(usd.observedAt) <= now + 60000 && usd.buy >= 1 && usd.sell >= 1) {
    rates.USD = { buy: usd.buy, sell: usd.sell, at: usd.observedAt,
      stale: usd.stale || now - Date.parse(usd.observedAt) > 1200000 };
  }
  if (eur.available) rates.EUR = { buy: raw.buy_bob_per_eur, sell: raw.sell_bob_per_eur, at: eur.observedAt, stale: eur.stale };
  const official = bcb.available && bcb.official_buy === bcb.official_sell && bcb.official_source_date <= today
    && Date.parse(bcb.official_observed_at) <= now + 60000 ? bcb : null;
  return { rates, official, contributors: rates.USD ? usd.platforms.map(p => p.name) : [] };
}

export function renderComparison(lang, model, indexable = true) {
  const t = copy[lang];
  const { rates, official, contributors } = model;
  const canonical = base + paths[lang];
  const en = lang !== 'es';
  const suffix = en ? '?lang=en' : '';
  const title = t.heading + ' | Bolivia Blue';
  const schema = { '@context': 'https://schema.org', '@type': 'WebPage', name: t.heading, description: t.description,
    url: canonical, inLanguage: lang, publisher: { '@type': 'Organization', name: 'Bolivia Blue', url: base + '/' },
    about: ['BOB', 'USD', 'EUR'].map(code => ({ '@type': 'Thing', name: code })) };
  const format = (n, digits = 2) => new Intl.NumberFormat(t.locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(n);
  const date = iso => new Intl.DateTimeFormat(t.locale, { timeZone: 'America/La_Paz', dateStyle: 'medium', timeStyle: 'short' }).format(Date.parse(iso));
  const currencies = ['USD', 'EUR'];
  const stale = `<strong class="warning">${t.stale}</strong>`;
  function card(code) {
    const r = rates[code];
    return `<section><h2>${code === 'USD' ? t.usd : t.eur} <small>${code}/BOB</small></h2>
      ${r ? `<p>${r.stale ? stale : ''}<time datetime="${r.at}">${date(r.at)}</time> · ${t.date}</p>
        <div>${t.pay} ${code} <b>${format(r.buy,4)} Bs</b></div>
        <div>${t.get} ${code} <b>${format(r.sell,4)} Bs</b></div>` : `<p>${t.missing}</p>`}</section>`;
  }
  function table(reverse) {
    // Numbers in the tables use the unrounded sides of the published pair.
    const cell = (code, n) => {
      const r = rates[code];
      if (!r || r.stale) return '—';
      return reverse ? format(n * r.sell) + ' BOB' : format(n / r.buy, n === 1 ? 4 : 2) + ' ' + code;
    };
    const examples = currencies.filter(code => rates[code] && !rates[code].stale)
      .map(code => (reverse ? '100 ' + code : '1000 BOB') + ' ≈ ' + cell(code, reverse ? 100 : 1000));
    const answer = examples.length ? `<h3>${reverse ? t.hundred : t.thousand}</h3>
      <p class="conversion-answer">${examples.join('<br>')} · ${t.before}</p>` : '';
    return `<section><h2>${reverse ? t.reverse : t.title}</h2>${answer}
      <table><caption>${t.before}</caption><thead><tr><th scope="col">${t.have}</th>${currencies.map(c => `<th scope="col">${reverse ? c + ' → BOB' : 'BOB → ' + c}</th>`).join('')}</tr></thead>
      <tbody>${[1,10,50,100,500,1000].map(n => `<tr><th scope="row">${n}${reverse ? '' : ' Bs'}</th>${currencies.map(c => `<td>${cell(c,n)}</td>`).join('')}</tr>`).join('')}</tbody></table></section>`;
  }
  const options = currencies.flatMap(c => {
    const r = rates[c];
    if (!r || r.stale) return [];
    return [`<option value="${c}" data-buy="${r.buy}">BOB → ${c}</option>`, `<option value="BOB" data-sell="${r.sell}">${c} → BOB</option>`];
  }).join('');
  return `<!doctype html>
<html lang="${lang}"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(t.description)}">
${indexable ? '' : '<meta name="robots" content="noindex,follow">'}
<link rel="canonical" href="${canonical}">
${[...langs, 'x-default'].map(l => `<link rel="alternate" hreflang="${l}" href="${base}${paths[l] || paths.es}">`).join('\n')}
<link rel="alternate" type="application/json" href="${base}/api/blue-rate">
<meta property="og:title" content="${escape(title)}"><meta property="og:url" content="${canonical}">
<meta property="og:description" content="${escape(t.description)}"><meta property="og:type" content="website">
<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/boliviano.css">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<','\\u003c')}</script>
<script defer src="/boliviano.js"></script>
</head><body><header><a class="brand" href="/${suffix}"><img src="/favicon.svg" alt="" width="30" height="30"> Bolivia Blue</a>
<nav>${langs.map(l => `<a href="${paths[l]}" lang="${l}" hreflang="${l}"${l === lang ? ' aria-current="page"' : ''}>${copy[l].name}</a>`).join(' ')}</nav></header>
<main><h1>${t.heading}</h1><p>${t.intro}</p>
<div class="grid">${currencies.map(card).join('')}</div>
<aside><strong>${t.official} · <a href="https://www.bcb.gob.bo/">BCB</a></strong> ${official ? `${official.stale ? stale : ''}1 USD = ${format(official.official_mid, 4)} BOB · <time datetime="${official.official_source_date}">${official.official_source_date}</time>` : t.missing} <a href="${paths[lang]}">${t.refresh} ↻</a></aside>
${options ? `<div id="converter" hidden><label>${t.calculator}<select id="pair">${options}</select></label>
<label>${t.amount}<input id="amount" type="number" inputmode="decimal" value="100" min="0" step="any" required></label>
<label>${t.fee}<input id="fee" type="number" inputmode="decimal" value="0" min="0" max="100" step="any" required></label>
<div>${t.receive}<output for="pair amount fee" aria-live="polite"></output></div></div>
${table(false)}${table(true)}` : ''}
<section><h2>${t.method}</h2><p>${t.explanation}</p><p>${t.origin}</p>
${contributors.length ? `<p>${t.sources} · ${contributors.join(' · ')}</p>` : ''}
<nav><a href="/${suffix}">${t.usd}</a><a href="/euro-a-boliviano${suffix}">${t.eur}</a>
<a href="/fuente-de-datos${suffix}">${t.detail}</a><a href="/datos-historicos${suffix}">${t.history}</a>
<a href="/api/blue-rate">${t.data} (JSON)</a><a href="/politica-de-privacidad${suffix}">${t.privacy}</a></nav></section>
</main></body></html>`;
}

import { cashLink } from '../frontend/src/data/cashQuote.js';
import { travelGuideTeaserCopy } from '../frontend/src/config/travelGuide.js';
import { marketExamples } from '../frontend/src/utils/marketExamples.js';
import { homeExchange } from '../frontend/src/utils/homeExchange.js';
import { estimateSale } from '../frontend/src/utils/estimateSale.js';
import { reportLinks } from '../frontend/src/data/reportLinks.js';
import durable from '../shared/dollarSnapshot.cjs';
import { comparisonStyle, dollarComparison, presetStyle } from '../frontend/src/utils/dollarComparison.js';
import comparisonPaths from '../shared/bolivianoPaths.cjs';
import { dollarGuide } from '../frontend/src/data/dollarGuides.js';
import { homeMarketSummary } from '../frontend/src/utils/homeMarketSummary.js';
import { formatDateTime } from '../frontend/src/utils/formatters.js';
import { bolivianBlueGuide } from '../frontend/src/data/bolivianBlueGuide.js';
import { rateReadingGuide } from '../frontend/src/data/rateReadingGuide.js';
import { getCuantoConversionGuide } from '../frontend/src/data/cuantoConversionGuide.js';
import { buildDollarRateSearchCopy, DOLLAR_SEARCH_PAGES } from '../frontend/src/utils/dollarRateSearchCopy.js';
import { homeConversionCopy } from '../frontend/src/utils/homeConversionCopy.js';
import { renderHomeSourceComparison } from '../frontend/src/utils/homeSourceComparison.js';

const escape = (value) => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const HEADINGS = {
  '/cotiza-dolar-paralelo': { es: 'Cómo cotizar el dólar paralelo en Bolivia', en: 'How to compare parallel dollar quotes in Bolivia' },
  '/bolivian-blue': { es: 'Cómo leer la cotización de Bolivian Blue', en: 'How to read a Bolivian Blue quote' },
  '/': { es: 'Dólar blue y paralelo en Bolivia hoy', en: 'Bolivia blue dollar rate today' },
  '/dolar-blue-hoy': { es: 'Gráfico del dólar blue en Bolivia y variación diaria', en: 'Bolivia blue dollar chart and daily changes' },
  '/cuanto-esta-dolar-bolivia': { es: '¿Cuánto Está el Dólar en Bolivia?', en: 'How Much is the Dollar in Bolivia?' },
};

function comparisonHtml(m) {
  if (!m) return '';
  return `<section data-dollar-comparison class="${comparisonStyle}">
    ${m.warning ? `<strong class="block text-amber-800 dark:text-amber-300">${escape(m.warning)}</strong>` : ''}
    ${m.board ? `<p class="font-semibold">${escape(m.board)}</p>` : ''}
    ${m.gap ? `<p class="text-xs">${escape(m.gap)}</p>` : ''}
    ${m.label ? `<h2 class="mt-2 font-semibold">${escape(m.label)}</h2>` : ''}
    <p class="tabular-nums">${escape(m.directions)}</p>
    <div class="mt-2 grid grid-cols-2 min-[440px]:grid-cols-4 gap-2">${m.presets.map(p => `<a class="${presetStyle}" href="${escape(p.href)}">${escape(p.label)}</a>`).join('')}</div>
    ${m.back ? `<a class="mt-2 inline-block underline" href="${escape(m.back.href)}">${escape(m.back.label)}</a>` : ''}
  </section>`;
}

/** Replace only the initial crawl shell and its page identity; keep canonical ownership. */
export function renderDollarRateHtml(html, path, rates = null, language = 'es', now = Date.now(), homeSummary = null) {
  if (!DOLLAR_SEARCH_PAGES[path]) return html;
  const model = buildDollarRateSearchCopy({ ...rates, page: DOLLAR_SEARCH_PAGES[path], language, now });
  const es = model.language === 'es';
  const enhanced = durable.routes.includes(path);
  const raw = rates?.homeSourceRate ?? { ...rates?.sourceRate, is_stale: rates?.isStale };
  const saved = enhanced && durable.snapshot(raw, now);
  const sourceComparison = enhanced ? renderHomeSourceComparison(raw, language, now) : '';
  const comparison = saved && path !== '/' ? comparisonHtml(dollarComparison(saved, language, false, now)) : '';
  const summary = (path === '/' || path === '/dolar-blue-hoy') ? homeMarketSummary(homeSummary, language, now) : null;
  const summaryHtml = summary ? `<section data-home-market-summary class="max-w-3xl mx-auto rounded-xl border border-gray-200 px-4 py-3 text-sm text-gray-700 space-y-2"><h2 class="font-semibold text-gray-900">${escape(summary.heading)}</h2><p>${escape(summary.summary)} ${escape(summary.change)}</p><p class="text-xs text-gray-600">${escape(summary.caveat)}</p><a class="text-emerald-700 underline" href="${escape(summary.href)}">${escape(summary.link)}</a></section>` : '';
  let out = html.replace(/<title>[\s\S]*?<\/title>/i, () => `<title>${escape(model.title)}</title>`);
  for (const [attribute, name, value] of [
    ['name', 'title', model.title], ['name', 'description', model.description],
    ['property', 'og:title', model.title], ['property', 'og:description', model.description],
    ['name', 'twitter:title', model.title], ['name', 'twitter:description', model.description],
  ]) {
    const pattern = new RegExp(`(<meta\\s+${attribute}=["']${name}["']\\s+content=)["'][^"']*["']`, 'i');
    out = out.replace(pattern, () => `<meta ${attribute}="${name}" content="${escape(value)}"`);
  }
  const mainPattern = /<main\b[^>]*data-seo-shell=["'][^"']*["'][^>]*>[\s\S]*?<\/main>/i;
  const previous = out.match(mainPattern)?.[0] || '';
  const oldNav = [...previous.matchAll(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi)].map((m) => m[0]).filter(nav => !nav.includes('data-home-source-links')).join('');
  const nav = es ? (oldNav || '<nav><a href="/">Inicio</a> · <a href="/dolar-blue-hoy">Dólar blue hoy</a> · <a href="/fuente-de-datos">Metodología</a> · <a href="/datos-historicos">Historial</a></nav>') : `<nav class="flex flex-wrap justify-center gap-3 mt-4"><a href="/?lang=en">Bolivia blue exchange rate today</a><a href="/dolar-blue-hoy?lang=en">Blue dollar chart</a><a href="/fuente-de-datos?lang=en">Methodology</a><a href="/datos-historicos?lang=en">Historical data</a></nav>`;
  const conversionGuide = path === '/cuanto-esta-dolar-bolivia' ? getCuantoConversionGuide(language) : null;
  // This route delegates amount estimates to the calculator; homepage arithmetic stays unchanged.
  const conversion = conversionGuide
    ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-3xl mx-auto" data-cuanto-reference-cards>${[[conversionGuide.buyLabel, model.buyStr], [conversionGuide.sellLabel, model.sellStr]].map(([label, value]) => `<div class="rounded-lg bg-white p-4"><p>${escape(label)}</p><p class="text-2xl font-bold">${value || '—'}</p><p>${escape(conversionGuide.unit)}</p></div>`).join('')}</div><section class="max-w-3xl mx-auto space-y-3" data-cuanto-conversion-guide><h2 class="text-xl font-semibold">${escape(conversionGuide.heading)}</h2><p>${escape(conversionGuide.explanation)}</p><div class="flex flex-wrap justify-center gap-3">${conversionGuide.presets.map((preset) => `<a href="${escape(preset.href)}" class="inline-flex items-center min-h-11 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">${escape(preset.label)}</a>`).join('')}</div></section>`
    : '';
  const pair = path === '/' ? `<p data-home-rate-line class="font-bold text-gray-900 tabular-nums"><span><small>${es ? 'Compra' : 'Buy'}</small> <strong data-live-buy>${model.buyStr || '—'}</strong></span> <span><small>${es ? 'Venta' : 'Sell'}</small> <strong data-live-sell>${model.sellStr || '—'}</strong></span></p>` : '';
  const conversionCopy = homeConversionCopy(language);
  const output = saved && !model.isStale ? estimateSale(100, saved.sell_bob_per_usd) : null;
  const homeConversion = `<p data-home-conversion class="font-semibold text-gray-800">${output ? `<span class="block" data-home-sale>${escape(conversionCopy.sale)} ${output} Bs</span>` : ''}${escape(conversionCopy.prefix)} <span data-live-usd100>${model.hasRates ? saved ? estimateSale(100, saved.buy_bob_per_usd) : Math.round(Number(model.buyStr) * 100) : '—'}</span> Bs<span class="mt-1 block text-xs font-normal leading-4 text-gray-500">${escape(conversionCopy.note)}</span></p>`;
  const observed = formatDateTime(model.observedAt, es ? 'es-BO' : 'en-US');
  const homeObservation = `<p data-home-observation class="text-gray-500">${observed
    ? `<span class="block">${es ? 'Lectura P2P' : 'P2P reading'}: <time datetime="${escape(model.observedAt)}">${escape(observed)}</time></span> <span class="block">${es ? '(hora de Bolivia)' : '(Bolivia time)'}${model.isStale ? (es ? ' · dato desactualizado' : ' · stale reading') : ''}</span>`
    : escape(model.observation)}</p>`;
  const page = DOLLAR_SEARCH_PAGES[path];
  const guide = ['cotiza', 'dolar-blue-hoy'].includes(page) ? dollarGuide(page, language)
    : path === '/bolivian-blue' ? bolivianBlueGuide(language) : rateReadingGuide(language);
  const guideActions = guide.actions
    ? `<div data-quote-guide-links class="flex flex-wrap justify-center gap-4 text-sm text-sky-700">${guide.actions.map(({href, lang, label}) =>
        `<a class="underline" href="${escape(href)}" hreflang="${escape(lang)}" lang="${escape(lang)}">${escape(label)}</a>`).join('')}</div>`
    : '';
  const examples = path === '/' && saved && marketExamples(saved, language, now);
  const exampleTable = examples ? `<section data-market-examples class="max-w-3xl mx-auto space-y-2">
    <h2 class="text-xl font-bold">${escape(examples.title)}</h2><p class="text-sm">${escape(examples.note)}</p>
    <table class="w-full text-sm text-right tabular-nums"><caption class="text-left pb-2"><time datetime="${escape(examples.iso)}">${escape(examples.stamp)}</time></caption>
    <thead><tr>${examples.labels.map(label => `<th scope="col" class="p-2 first:text-left">${escape(label)}</th>`).join('')}</tr></thead>
    <tbody>${examples.rows.map(row => `<tr class="border-t"><th scope="row" class="p-2 text-left"><a class="underline text-sky-700" href="${escape(row.href)}">${row.amount}</a></th><td class="p-2">${escape(row.buy)}</td><td class="p-2">${escape(row.sell)}</td></tr>`).join('')}</tbody></table></section>` : '';
  const homeHref = (pathname) => `${pathname}${es ? '' : '?lang=en'}`;
  const readingGuide = `<section class="max-w-3xl mx-auto space-y-4" data-rate-reading-guide><h2 class="text-2xl font-bold">${escape(guide.heading)}</h2>${guide.items.map(([q, a]) => `<div><h3 class="font-semibold">${escape(q)}</h3><p>${escape(a)}</p></div>`).join('')}<p><a href="${homeHref('/plataformas')}">${es ? 'Plataformas y comisiones' : 'Platforms and fees'}</a> · <a href="${homeHref('/acerca-de')}">${es ? 'Quién publica los datos' : 'Who publishes the rates'}</a> · <a href="${homeHref('/prensa')}#corte-informativo">${es ? 'Corte informativo para prensa' : 'Newsroom snapshot'}</a> · <a href="${homeHref('/fuente-de-datos')}">${es ? 'Metodología y límites' : 'Methodology and limits'}</a> · <a href="${homeHref('/datos-historicos')}">${es ? 'Gráfico y descargas históricas' : 'History chart and downloads'}</a></p></section>`;
  const headingAttributes = path === '/'
    ? 'data-home-heading class="font-bold text-gray-900"'
    : 'class="text-3xl sm:text-5xl font-bold text-gray-900"';
  const cash = cashLink(language);
  const cashCardLink = `<aside class="max-w-3xl mx-auto rounded-xl border border-sky-200 p-4"><h2 class="font-semibold">${es ? '¿Efectivo o tarjeta en Bolivia?' : 'Cash or card in Bolivia?'}</h2><p>${es ? 'Compará el dólar blue, la referencia BCB y el costo de tu tarjeta después de comisiones.' : 'Compare the blue dollar, BCB reference and your card cost after fees.'}</p><a class="text-sky-700 underline" href="${homeHref('/efectivo-o-tarjeta-bolivia')}">${es ? 'Ver el comparador del día' : 'Open the daily comparison'}</a><a class="block text-sky-700 underline" href="${cash.href}">${cash.label}</a><a class="block text-sky-700 underline" href="${homeHref('/comparar-qr-tarjeta')}#pay-qr">${es ? 'Pagar un QR con USD' : 'Pay a QR code with USD'}</a></aside>`;
  const homeCitationLinks = `<div class="flex flex-wrap items-center gap-x-4 gap-y-2 mt-3 text-xs text-gray-600"><a href="${homeHref('/fuente-de-datos')}" class="font-medium text-emerald-700">${es ? 'Metodología' : 'Methodology'}</a><a href="${homeHref('/prensa')}" class="font-medium text-emerald-700">${es ? 'Cómo citar' : 'How to cite'}</a><a href="/llms.txt" class="font-medium text-emerald-700">llms.txt</a><a href="${homeHref('/api-docs')}" class="font-medium text-emerald-700">API</a></div>`;
  const homeAnswer = `<section class="rounded-xl border border-emerald-200/80 bg-emerald-50/60 px-3 py-3 sm:px-6 sm:py-5 mt-4 max-w-3xl mx-auto text-left" aria-label="${es ? 'Respuesta sobre el dólar blue hoy' : 'Blue dollar answer for today'}" data-ai-citation="rate-answer"><details><summary class="cursor-pointer list-none text-sm text-gray-800"><span class="font-medium">${es ? 'Referencia P2P · Bolivia Blue' : 'P2P reference · Bolivia Blue'}</span> <span class="text-xs text-emerald-700">(${es ? 'metodología' : 'methodology'})</span></summary><p class="mt-2 text-sm leading-relaxed text-gray-800" data-dollar-rate-answer>${escape(model.answer)}</p>${homeCitationLinks}</details></section>`;
  // The retained shell cannot open the React-only alert form while its module is unavailable.
  const x = homeExchange(path === '/' ? saved : null, language, now);
  const suffix = es ? '' : '?lang=en';
  const homeHero = `<section data-home-rate-hero class="bb-home">
    <div class="bb-title"><h1 ${headingAttributes}>${HEADINGS['/'][model.language]}</h1>
      <div class="bb-jumps"><a href="${homeHref('/dolar-blue-hoy')}">${es ? 'Gráfico del dólar blue hoy' : 'Today’s blue dollar chart'} ↗</a><a href="${homeHref('/cotiza-dolar-paralelo')}">${es ? 'Cómo comparar ofertas' : 'Compare quotes'} ↗</a></div>
    </div>
    <div class="bb-deck" data-dollar-comparison>
      <div class="bb-market">
        <div class="bb-landscape"><span>USDT / BOB</span><small>${x.unit}</small><span class="sr-only">${es ? 'Referencia P2P USDT/BOB · Bs por USD' : 'P2P USDT/BOB reference · Bs per USD'}</span></div>
        <div data-home-hero-rates data-state="${model.isStale ? 'stale' : model.hasRates ? 'ready' : 'unavailable'}">${pair}${homeConversion}${homeObservation}</div>
        ${x.board ? `<div class="bb-board"><span>${escape(x.board)}</span>${x.gap ? `<span>${x.gapTitle} <b>${escape(x.gap)}</b></span>` : ''}</div>` : ''}
        ${x.warning ? `<strong class="bb-warning">${escape(x.warning)}</strong>` : ''}
      </div>
      <div class="bb-convert google-anno-skip">
        <div class="bb-convert-title"><h2>${x.title}</h2><a href="${comparisonPaths[model.language]}">${x.euro} ↗</a></div>
        <div class="bb-fields" data-quick-start data-sell="${output ? Number(saved.sell_bob_per_usd) : ''}">
          <label><span>${x.input} · USDT</span><input id="home-quick-usd" inputmode="decimal" autocomplete="off" maxlength="17" value="100" placeholder="0"></label>
          <span class="bb-swap" aria-hidden="true">→</span>
          <label class="bb-receive"><span>${x.output} · BOB</span><input id="home-quick-receive" inputmode="decimal" autocomplete="off" maxlength="17" value="${output ?? ''}" placeholder="0"></label>
        </div>
        <div class="bb-presets">${(x.presets ?? []).map(p => `<a href="${escape(p.href)}"${p.amount === 100 ? ' aria-current="true"' : ''}>${escape(p.label)}</a>`).join('')}</div>
        <p class="bb-hint"><span role="status">${output ? '' : x.noPrice + ' · '}</span>${output ? `<b>${x.sell} · ${model.sellStr} &nbsp;</b>` : ''}${x.hint}</p>
        <a class="bb-primary" href="/calculadora${suffix}">${es ? 'Convertir dólares a bolivianos' : 'Convert dollars to bolivianos'} <span aria-hidden="true">→</span></a>
        <script>
          (() => {
            const box = document.currentScript.parentElement;
            const fields = box.querySelector('[data-quick-start]');
            const [give, receive] = fields.querySelectorAll('input');
            const rate = Number(fields.dataset.sell);
            const link = box.querySelector('.bb-primary');
            const status = box.querySelector('[role=status]');
            fields.addEventListener('focusin', e => e.target.select());
            fields.addEventListener('input', e => {
              const reverse = e.target === receive;
              fields.dataset.edited = reverse ? 'receive' : 'give';
              const raw = e.target.value.trim().replace(',', '.');
              const value = /^(?:[0-9]{1,12}(?:[.][0-9]{0,4})?|[.][0-9]{1,4})$/.test(raw) ? Number(raw) : 0;
              const result = rate && value ? (reverse ? value / rate : value * rate).toFixed(reverse ? 4 : 2) : '';
              const valid = Number(result) > 0;
              (reverse ? give : receive).value = valid ? result : '';
              status.textContent = valid ? '' : (!rate ? '${x.noPrice}' : value ? '${x.tooSmall}' : '${x.missing}') + ' · ';
              const url = new URL(link.href);
              if (valid) url.searchParams.set('usd', give.value.replace(',', '.'));
              else url.searchParams.delete('usd');
              link.href = url.href;
              box.querySelectorAll('[aria-current]').forEach(a => a.removeAttribute('aria-current'));
            });
          })();
        </script>
      </div>
    </div>
    ${summaryHtml}
    <div class="bb-tools">${homeAnswer}<div class="flex flex-wrap items-center justify-center gap-3" data-home-secondary-actions>
      <a href="${homeHref('/efectivo-o-tarjeta-bolivia')}">${es ? 'Efectivo vs. tarjeta hoy' : 'Cash vs. card today'}</a>
      <a href="${homeHref('/comprar-dolares')}">${es ? 'Cómo comprar dólares' : 'How to buy dollars'}</a>
      <a href="${comparisonPaths[model.language]}">${es ? 'Bolivianos a dólares y euros' : 'Bolivianos to dollars and euros'}</a>
      <a href="${homeHref('/euro-a-boliviano')}">${es ? 'Euro blue en Bolivia' : 'Euro to bolivianos'}</a>
      <a href="${homeHref('/que-es-dolar-blue')}">${es ? '¿Qué es el dólar blue?' : 'What is the blue dollar?'}</a>
      <a href="${homeHref('/usdt-bolivia')}">${es ? 'Cómo convertir USDT a bolivianos' : 'How to convert USDT to bolivianos'}</a>
      <a href="${es ? '/?lang=en' : '/'}" hreflang="${es ? 'en' : 'es'}" lang="${es ? 'en' : 'es'}">${es ? 'View rates in English' : 'Ver cotizaciones en español'}</a>
      <a href="${homeHref('/comparacion')}">${es ? 'Brecha entre el dólar blue y el oficial' : 'Blue vs. official exchange rate'}</a>
    </div></div>
  </section>`;

  // Keep the existing React traveler teaser discoverable before JavaScript runs.
  const travel = travelGuideTeaserCopy(model.language);
  const travelerCash = cashLink(model.language);
  const travelerTeaser = `<aside data-travel-guide-teaser class="mt-6 max-w-2xl mx-auto rounded-2xl border border-gray-200 px-5 py-4 text-center"><p class="text-xs font-semibold text-gray-500">${escape(travel.eyebrow)}</p><h2 class="mt-1 text-lg font-semibold text-gray-900">${escape(travel.heading)}</h2><p class="mt-1 text-sm text-gray-600">${escape(travel.description)}</p><a href="${escape(travel.href)}" class="mt-3 inline-flex min-h-11 items-center rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">${escape(travel.label)}</a><a href="${escape(travelerCash.href)}" class="mt-3 block text-sm text-sky-700 underline">${escape(travelerCash.label)}</a></aside>`;

  const shell = path === '/'
    ? `<main class="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-5 sm:py-8 md:py-6 space-y-6 sm:space-y-8 md:space-y-10" data-seo-shell="${es ? 'home' : 'english'}">${homeHero}<div class="bb-evidence">${sourceComparison}<div class="my-4 flex flex-wrap justify-center gap-4 text-sm text-blue-700 underline">${reportLinks(language).map(([href,label]) => `<a href="${escape(href)}">${escape(label)}</a>`).join('')}</div></div>${cashCardLink}<aside class="max-w-3xl mx-auto rounded-xl border border-sky-200 p-4"><h2 class="font-semibold">${es?'¿Pagar con QR o tarjeta?':'Pay by QR or card?'}</h2><p>${es?'Compará la cotización de tu app y todas las comisiones para la misma compra.':'Compare your app quote and all fees for the same purchase.'}</p><a href="${homeHref('/comparar-qr-tarjeta')}" class="text-sky-700 underline">${es?'Comparar QR y tarjeta':'Compare QR and card'} →</a></aside>${travelerTeaser}${nav}${exampleTable}${readingGuide}</main>`
    : `<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="${es ? DOLLAR_SEARCH_PAGES[path] : 'english'}"><div class="text-center space-y-4 mb-8"><h1 ${headingAttributes}>${['/bolivian-blue', '/dolar-blue-hoy', '/cotiza-dolar-paralelo'].includes(path) ? HEADINGS[path][model.language] : es ? HEADINGS[path].es : escape(model.title)}</h1><p class="text-base text-gray-600 max-w-3xl mx-auto" data-dollar-rate-answer>${escape(model.answer)}</p>${conversion}${comparison}${guideActions}${nav}</div>${summaryHtml}${sourceComparison}${readingGuide}</main>`;
  out = out.replace(mainPattern, () => shell);
  out = out.replace(/<script\b[^>]*id=["']home-market-summary-data["'][^>]*>[\s\S]*?<\/script>/gi, '');
  if (summary) out = out.replace('</head>', () => `<script type="application/json" id="home-market-summary-data">${JSON.stringify(homeSummary).replaceAll('<', '\\u003c')}</script></head>`);
  out = out.replace(/<script type="application\/json" id="bb-dollar-snapshot">[^<]*<\/script>/gi, '');
  if (saved) out = out.replace('</head>', () => `<script type="application/json" id="bb-dollar-snapshot">${JSON.stringify(saved).replaceAll('<', '\\u003c')}</script></head>`);
  // Initial shells contain only WebPage/Breadcrumb. Update that existing WebPage, not new hidden facts.
  out = out.replace(/(<script\b[^>]*type=["']application\/ld\+json["'][^>]*>)([\s\S]*?)(<\/script>)/gi, (all, start, json, end) => {
    try {
      const schema = JSON.parse(json);
      if (schema['@type'] === 'WebApplication') return '';
      if (schema['@type'] === 'WebSite' || schema['@type'] === 'Organization') {
        delete schema.description;
        return `${start}${JSON.stringify(schema).replaceAll('<', '\\u003c')}${end}`;
      }
      if (schema['@type'] !== 'WebPage') return all;
      schema.name = model.title;
      schema.description = model.answer;
      if (model.observedAt) schema.dateModified = model.observedAt;
      else delete schema.dateModified;
      return `${start}${JSON.stringify(schema).replaceAll('<', '\\u003c')}${end}`;
    } catch { return all; }
  });
  return out;
}

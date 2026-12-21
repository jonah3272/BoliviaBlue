/**
 * SEO Phase 4/5: Inject crawlable static shell and minimal JSON-LD into built HTML.
 * Runs after `vite build`. Injects H1, intro, links, and route-specific JSON-LD so
 * crawlers see content without waiting for JS. React replaces shell on hydrate.
 */

const fs = require('fs');
const path = require('path');
const https = require('https');

const DIST = path.join(__dirname, '..', 'dist');
const BASE_URL = 'https://www.boliviablue.com';
const RATE_API = process.env.BUILD_RATE_API_URL || `${BASE_URL}/api/blue-rate`;
const RATE_FETCH_RETRIES = 3;
const RATE_FETCH_DELAY_MS = 2000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractBuySell(payload) {
  if (!payload || typeof payload !== 'object') {
    return { buy: null, sell: null, updatedAt: null, buyEur: null, sellEur: null, buyBrl: null, sellBrl: null, buyCop: null, sellCop: null };
  }
  const buy = payload.buy_bob_per_usd ?? payload.buy ?? null;
  const sell = payload.sell_bob_per_usd ?? payload.sell ?? null;
  const updatedAt = payload.updated_at_iso ?? payload.t ?? null;
  return {
    buy,
    sell,
    updatedAt,
    buyEur: payload.buy_bob_per_eur ?? null,
    sellEur: payload.sell_bob_per_eur ?? null,
    buyBrl: payload.buy_bob_per_brl ?? null,
    sellBrl: payload.sell_bob_per_brl ?? null,
    buyCop: payload.buy_bob_per_cop ?? null,
    sellCop: payload.sell_bob_per_cop ?? null,
    eurUpdatedAt: payload.eur_updated_at_iso ?? updatedAt,
  };
}

/** Fetch live USD/BOB with retries; optional BUILD_RATE_BUY/SELL env fallback for CI. */
async function fetchLiveRate() {
  const envBuy = process.env.BUILD_RATE_BUY;
  const envSell = process.env.BUILD_RATE_SELL;
  if (envBuy && envSell) {
    const buy = Number(envBuy);
    const sell = Number(envSell);
    if (fmtRate(buy) && fmtRate(sell)) {
      return { buy, sell, updatedAt: null, source: 'env', buyEur: null, sellEur: null, buyBrl: null, sellBrl: null, buyCop: null, sellCop: null };
    }
  }

  let lastErr;
  for (let attempt = 1; attempt <= RATE_FETCH_RETRIES; attempt += 1) {
    try {
      const payload = await fetchJson(RATE_API);
      const { buy, sell, updatedAt } = extractBuySell(payload);
      if (fmtRate(buy) && fmtRate(sell)) {
        return {
          buy,
          sell,
          updatedAt,
          buyEur: payload.buy_bob_per_eur ?? null,
          sellEur: payload.sell_bob_per_eur ?? null,
          buyBrl: payload.buy_bob_per_brl ?? null,
          sellBrl: payload.sell_bob_per_brl ?? null,
          buyCop: payload.buy_bob_per_cop ?? null,
          sellCop: payload.sell_bob_per_cop ?? null,
          eurUpdatedAt: payload.eur_updated_at_iso ?? updatedAt,
          rawPayload: payload,
          isStale: payload.is_stale === true,
          source: 'api',
        };
      }
      lastErr = new Error('Rate payload missing valid buy/sell');
    } catch (err) {
      lastErr = err;
    }
    if (attempt < RATE_FETCH_RETRIES) {
      await sleep(RATE_FETCH_DELAY_MS);
    }
  }
  throw lastErr || new Error('Could not fetch live rate');
}

function fetchJson(url, timeoutMs = 8000, redirectHops = 0) {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { headers: { Accept: 'application/json' } }, (res) => {
      const code = res.statusCode || 0;
      if ([301, 302, 307, 308].includes(code) && res.headers.location) {
        if (redirectHops >= 5) {
          reject(new Error('Too many redirects'));
          res.resume();
          return;
        }
        const next = res.headers.location.startsWith('http')
          ? res.headers.location
          : new URL(res.headers.location, url).toString();
        res.resume();
        fetchJson(next, timeoutMs, redirectHops + 1).then(resolve).catch(reject);
        return;
      }
      if (code >= 400) {
        reject(new Error(`HTTP ${code}`));
        res.resume();
        return;
      }
      let body = '';
      res.setEncoding('utf8');
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(timeoutMs, () => {
      req.destroy(new Error('timeout'));
    });
  });
}

function fmtRate(n) {
  const x = Number(n);
  // Never bake Compra 0.00 into static shells for Google.
  if (!Number.isFinite(x) || x < 1) return null;
  return x.toFixed(2);
}

function fmtCopThousand(n) {
  const x = Number(n);
  if (!Number.isFinite(x) || x <= 0) return null;
  const scaled = x * 1000;
  if (scaled < 1) return null;
  return scaled.toFixed(2);
}

function formatSnippetTime(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat('es-BO', {
      timeZone: 'America/La_Paz',
      day: 'numeric',
      month: 'numeric',
      year: '2-digit',
      hour: 'numeric',
      minute: '2-digit',
    }).format(d);
  } catch {
    return null;
  }
}

function usd100FromBuy(buy) {
  const n = Number(buy);
  if (!Number.isFinite(n) || n < 1) return null;
  return String(Math.round(n * 100));
}

function fillLiveRateSlots(html, buy, sell, updatedAt) {
  if (!html) return html;
  if (!html.includes('data-live-buy') && !html.includes('data-live-usd100')) return html;
  const when = formatSnippetTime(updatedAt);
  let out = html;
  if (buy != null) out = out.replace(/(data-live-buy[^>]*>)[^<]*/gi, `$1${buy}`);
  if (sell != null) out = out.replace(/(data-live-sell[^>]*>)[^<]*/gi, `$1${sell}`);
  const usd100 = usd100FromBuy(buy);
  if (usd100) out = out.replace(/(data-live-usd100[^>]*>)[^<]*/gi, `$1${usd100}`);
  if (updatedAt) {
    out = out.replace(/\sdatetime="[^"]*"/gi, ` datetime="${updatedAt}"`);
  }
  if (when) {
    out = out.replace(/(data-live-when[^>]*>)[^<]*/gi, `$1${when}`);
  }
  return out;
}

/** Apply live buy/sell into static meta + shell so crawlers see numbers without JS. */
function applyLiveRatesToRoutes(buy, sell, updatedAt, extra = {}) {
  const b = fmtRate(buy);
  const s = fmtRate(sell);
  if (!b || !s) return false;
  const when = formatSnippetTime(updatedAt);

  const home = ROUTES['/'];
  home.title = `Dólar Blue Bolivia: Compra ${b} · Venta ${s} | Bolivia Blue`;
  home.description = `El dólar paralelo (blue) en Bolivia cotiza hoy en Bs ${b} para la compra y Bs ${s} para la venta${when ? `, con lectura verificada el ${when}` : ''}, desde Bolivia Blue.`;
  home.shell = fillLiveRateSlots(home.shell, b, s, updatedAt);

  const hoy = ROUTES['/dolar-blue-hoy'];
  if (hoy) {
    hoy.title = `Dólar Blue Hoy Bolivia: Compra ${b} · Venta ${s}`;
    hoy.description = `Dólar blue hoy en Bolivia: compra Bs ${b} y venta Bs ${s}${when ? ` (${when})` : ''}. Referencia P2P USDT, actualizada cada 15 min.`;
    hoy.shell = fillLiveRateSlots(hoy.shell, b, s, updatedAt);
  }

  const vivo = ROUTES['/dolar-paralelo-bolivia-en-vivo'];
  if (vivo) {
    vivo.title = `Dólar Paralelo Bolivia EN VIVO: ${b} / ${s}`;
    vivo.description = `Dólar paralelo Bolivia EN VIVO: compra Bs ${b} y venta Bs ${s}${when ? ` (${when})` : ''}. Cotización cada 15 min desde P2P USDT.`;
    vivo.shell = fillLiveRateSlots(vivo.shell, b, s, updatedAt);
  }

  const cuanto = ROUTES['/cuanto-esta-dolar-bolivia'];
  if (cuanto) {
    cuanto.title = `¿Cuánto está el dólar en Bolivia? Compra ${b} · Venta ${s}`;
    cuanto.description = `¿Cuánto está el dólar en Bolivia hoy? Blue/paralelo: compra Bs ${b}, venta Bs ${s}${when ? ` (${when})` : ''}. Actualizado cada 15 min.`;
    cuanto.shell = fillLiveRateSlots(cuanto.shell, b, s, updatedAt);
  }

  const cotiza = ROUTES['/cotiza-dolar-paralelo'];
  if (cotiza) {
    cotiza.title = `Cotiza el Dólar Paralelo: Compra ${b} · Venta ${s}`;
    cotiza.description = `Cotiza el dólar paralelo en Bolivia: compra Bs ${b}, venta Bs ${s}${when ? ` (${when})` : ''}. Datos cada 15 min desde P2P USDT.`;
    cotiza.shell = fillLiveRateSlots(cotiza.shell, b, s, updatedAt);
  }

  const santa = ROUTES['/dolar-blue-santa-cruz'];
  if (santa) {
    santa.title = `Dólar Blue Santa Cruz Hoy: Compra ${b} · Venta ${s}`;
    santa.description = `Dólar blue en Santa Cruz hoy: compra Bs ${b}, venta Bs ${s}. Misma mediana nacional P2P.`;
    santa.shell = fillLiveRateSlots(santa.shell, b, s, updatedAt);
  }
  const lapaz = ROUTES['/dolar-blue-la-paz'];
  if (lapaz) {
    lapaz.title = `Dólar Blue La Paz Hoy: Compra ${b} · Venta ${s}`;
    lapaz.description = `Dólar blue en La Paz hoy: compra Bs ${b}, venta Bs ${s}. Misma mediana nacional P2P.`;
    lapaz.shell = fillLiveRateSlots(lapaz.shell, b, s, updatedAt);
  }
  const cba = ROUTES['/dolar-blue-cochabamba'];
  if (cba) {
    cba.title = `Dólar Blue Cochabamba Hoy: Compra ${b} · Venta ${s}`;
    cba.description = `Dólar blue en Cochabamba hoy: compra Bs ${b}, venta Bs ${s}. Misma mediana nacional P2P.`;
    cba.shell = fillLiveRateSlots(cba.shell, b, s, updatedAt);
  }

  const guia = ROUTES['/guia-dinero-bolivia'];
  if (guia) {
    guia.title = `Guía de dinero Bolivia 2026 | Blue compra ${b} · venta ${s}`;
    guia.description = `Guía para viajeros: efectivo, tarjetas, cajeros y dólar blue (compra Bs ${b} · venta Bs ${s}). Tasas en vivo.`;
    guia.shell = fillLiveRateSlots(guia.shell, b, s, updatedAt);
  }
  const moneyGuide = ROUTES['/bolivia-money-guide'];
  if (moneyGuide) {
    moneyGuide.title = `Bolivia Money Guide 2026 | Blue buy ${b} · sell ${s}`;
    moneyGuide.description = `Traveler money guide: cash, cards, ATMs, and Bolivia’s blue dollar (buy Bs ${b} · sell Bs ${s}). Live rates.`;
    moneyGuide.shell = fillLiveRateSlots(moneyGuide.shell, b, s, updatedAt);
  }

  const copB = fmtCopThousand(extra.buyCop);
  const copS = fmtCopThousand(extra.sellCop);
  const peso = ROUTES['/peso-a-boliviano'];
  if (peso && copB && copS) {
    peso.title = `Peso colombiano a boliviano: 1.000 COP ≈ ${copB} / ${copS} Bs`;
    peso.description = `Peso colombiano (COP) a boliviano: 1.000 COP ≈ compra Bs ${copB} · venta Bs ${copS}. Derivado de USDT/COP en vivo, no un tipo inventado.`;
    peso.shell = fillLiveRateSlots(peso.shell, copB, copS, extra.copUpdatedAt || updatedAt);
  }

  return true;
}

/** Helper: build minimal WebPage + BreadcrumbList for a route */
function buildStaticJsonLd(routePath, routeName, pageName, pageDescription, extraSchemas = []) {
  const canonical = BASE_URL + routePath;
  const webPage = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: pageName,
    description: pageDescription,
    url: canonical,
    inLanguage: routePath === '/bolivia-money-guide' ? 'en-US' : 'es-BO',
    isPartOf: { '@type': 'WebSite', name: 'Bolivia Blue', url: BASE_URL },
    publisher: { '@type': 'Organization', name: 'Bolivia Blue', url: BASE_URL }
  };
  const breadcrumbItems = [{ name: routePath === '/' ? 'Inicio' : 'Home', url: '/' }];
  if (routePath !== '/') breadcrumbItems.push({ name: routeName, url: routePath });
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: BASE_URL + item.url
    }))
  };
  return [webPage, breadcrumb, ...extraSchemas];
}

/** Shell HTML for homepage (/) - Spanish — one rate snapshot, no duplicate "today" figures */
const SHELL_HOME = `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="home">
  <div class="text-center space-y-4 mb-8">
    <h1 data-home-heading class="font-bold text-gray-900">Dólar blue y paralelo en Bolivia hoy</h1>
    <p class="text-base text-gray-600">Bolivian Blue · dólar blue hoy en Bolivia</p>
    <p data-home-rate-line class="font-bold text-gray-900 tabular-nums">
      <span>Compra <span data-live-buy>—</span></span> <span>· Venta <span data-live-sell>—</span></span>
    </p>
    <p class="text-base sm:text-lg text-gray-700 max-w-2xl mx-auto" data-seo-rate-sentence>
      El dólar paralelo (blue) en Bolivia cotiza hoy en Bs <span data-live-buy>—</span> para la compra y Bs <span data-live-sell>—</span> para la venta, con lectura verificada el <time data-live-when datetime="">—</time>, desde Bolivia Blue.
    </p>
    <p data-home-conversion class="font-semibold text-gray-800">
      Comprar 100 USDT: pagarías ≈ <span data-live-usd100>—</span> Bs.
      <span class="block text-xs">Referencia P2P USDT/BOB, antes de comisiones; no es una cotización de dólares en efectivo.</span>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces principales">
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/prensa" class="text-blue-600 font-medium">Prensa</a>
      <a href="/fuente-de-datos" class="text-blue-600 font-medium">Fuente de datos</a>
      <a href="/binance-p2p-bolivia" class="text-blue-600 font-medium">Binance P2P</a>
      <a href="/guia-dinero-bolivia" class="text-blue-600 font-medium">Guía de dinero para viajeros</a>
      <a href="/euro-a-boliviano" class="text-blue-600 font-medium">Euro blue</a>
      <a href="/real-a-boliviano">Real brasileño a boliviano</a>
      <a href="/peso-a-boliviano">Peso colombiano a boliviano</a>
      <a href="/peso-argentino-a-boliviano">Peso argentino a boliviano</a>
      <a href="/peso-chileno-a-boliviano">Peso chileno a boliviano</a>
      <a href="/sol-a-boliviano">Sol peruano a boliviano</a>
    </nav>
    <nav class="flex flex-wrap justify-center gap-3 mt-3" aria-label="Cotización por ciudad">
      <a href="/dolar-blue-santa-cruz" class="text-blue-600 font-medium">Santa Cruz</a>
      <a href="/dolar-blue-la-paz" class="text-blue-600 font-medium">La Paz</a>
      <a href="/dolar-blue-cochabamba" class="text-blue-600 font-medium">Cochabamba</a>
    </nav>
    <nav class="flex flex-wrap justify-center gap-3 mt-3" aria-label="Bolivia Blue">
      <a href="/acerca-de" class="text-blue-600 font-medium">Sobre Bolivia Blue</a>
      <a href="/publicitar" class="text-blue-600 font-medium">Publicitar en Bolivia Blue</a>
      <a href="/blog" class="text-blue-600 font-medium">Blog</a>
      <a href="/terminos" class="text-blue-600 font-medium">Términos y Condiciones</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim();



/** Route config: path -> { title, description, canonical, shell, getJsonLd } */
const ROUTES = {
  '/': {
    title: 'Dólar blue Bolivia hoy: compra y venta P2P | Bolivia Blue',
    description: 'Consultá la referencia P2P USDT/BOB del dólar blue en Bolivia: compra, venta, hora de lectura e historial. No es cotización de efectivo.',
    canonical: BASE_URL + '/',
    shell: SHELL_HOME,
    getJsonLd: () => buildStaticJsonLd('/', 'Inicio', 'Dólar Blue Bolivia Hoy', 'Dólar blue Bolivia hoy: compra y venta de referencia P2P (USDT), actualizadas cada 15 min.', [])
  },
  '/dolar-blue-hoy': {
    title: 'Gráfico del dólar blue en Bolivia | Evolución diaria',
    description: 'Consultá el gráfico del dólar blue, la evolución de compra y venta y el historial de cotizaciones P2P en Bolivia.',
    canonical: BASE_URL + '/dolar-blue-hoy',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="dolar-blue-hoy">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Gráfico del dólar blue en Bolivia y variación diaria</h1>
    <p class="text-base text-gray-600">Cotización del dólar blue hoy: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por USD. Referencia P2P (USDT).</p>
    <p class="text-sm text-gray-700 max-w-2xl mx-auto">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). Metodología: <a href="/fuente-de-datos">fuente de datos</a>.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Dólar blue hoy en Bolivia</a>
      <a href="/euro-a-boliviano" class="text-blue-600 font-medium">Euro blue</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/dolar-blue-hoy', 'Dólar Blue Hoy', 'Gráfico del dólar blue en Bolivia y variación diaria', 'Evolución de la referencia P2P en Bolivia y datos históricos.', [])
  },
  '/dolar-paralelo-bolivia-en-vivo': {
    title: 'Dólar Paralelo Bolivia EN VIVO | Cotización Ahora',
    description: 'Dólar paralelo Bolivia EN VIVO: cotización del mercado cambiario actualizada cada 15 min. Ver precio de compra y venta ahora.',
    canonical: BASE_URL + '/dolar-blue-hoy',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="dolar-paralelo-bolivia-en-vivo">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Dólar Paralelo Bolivia EN VIVO</h1>
    <p class="text-base text-gray-600">Cotización del dólar paralelo Bolivia EN VIVO. Actualizamos cada 15 minutos con datos de Binance P2P.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/cuanto-esta-dolar-bolivia" class="text-blue-600 font-medium">¿Cuánto está el dólar?</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/dolar-blue-hoy', 'Dólar Paralelo Bolivia EN VIVO', 'Dólar Paralelo Bolivia EN VIVO', 'Cotización del dólar paralelo Bolivia EN VIVO. Actualizamos cada 15 minutos con datos de Binance P2P.', [])
  },
  '/cuanto-esta-dolar-bolivia': {
    title: '¿Cuánto Está el Dólar en Bolivia Hoy? Precio Actual',
    description: '¿Cuánto está el dólar en Bolivia hoy? Precio actual del dólar blue (paralelo), actualizado cada 15 min. Calculadora y gráficos incluidos.',
    canonical: BASE_URL + '/cuanto-esta-dolar-bolivia',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="cuanto-esta-dolar-bolivia">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">¿Cuánto Está el Dólar en Bolivia?</h1>
    <p class="text-base text-gray-600">Precio del dólar hoy (blue / paralelo / mercado negro de referencia P2P): compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs. 100 USD ≈ <span data-live-usd100>—</span> Bs. No es ventanilla ni BCB. Usá la calculadora para cualquier monto.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/cuanto-esta-dolar-bolivia', '¿Cuánto Está el Dólar?', '¿Cuánto Está el Dólar en Bolivia?', 'Respuesta directa: el precio actual del dólar blue está abajo; usa la calculadora para cualquier monto.', [])
  },
  '/bolivian-blue': {
    title: 'Bolivian Blue Bolivia – Dólar Paralelo | Bolivia Blue',
    description: 'Referencia del dólar blue en Bolivia a partir de USDT/BOB P2P. Lectura P2P no disponible. No es cotización de efectivo.',
    canonical: BASE_URL + '/bolivian-blue',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="bolivian-blue">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Bolivian Blue – Tipo de Cambio Dólar Blue Bolivia</h1>
    <p class="text-base text-gray-600 max-w-2xl mx-auto">Bolivian Blue hoy: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por USD. Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). Referencia P2P, no cotización de efectivo. Se intentan actualizaciones periódicas y puede haber demoras.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Related links">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/bolivian-blue', 'Bolivian Blue', 'Bolivian Blue – Tipo de Cambio Dólar Blue Bolivia', 'Bolivian Blue: referencia P2P USDT/BOB del dólar paralelo en Bolivia, no cotización de efectivo.', [])
  },
  '/que-es-dolar-blue': {
    title: '¿Qué es el dólar blue en Bolivia? Guía y referencia P2P',
    description: 'Qué es el dólar blue en Bolivia, cómo se compara con la referencia oficial y qué mide la cotización P2P USDT/BOB.',
    canonical: BASE_URL + '/que-es-dolar-blue',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="que-es-dolar-blue">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">¿Qué es el Dólar Blue?</h1>
    <p class="text-base text-gray-600">El dólar blue o paralelo se refiere a cotizaciones fuera de la referencia oficial. Bolivia Blue muestra una referencia digital P2P de USDT/BOB, no una cotización de efectivo.</p>
    <p class="text-base text-gray-600">La referencia publicada por el BCB y las cotizaciones P2P miden mercados distintos y pueden variar. La lectura P2P usa las fuentes disponibles; consultá su hora, metodología y costos antes de comparar.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
      <a href="/fuente-de-datos" class="text-blue-600 font-medium">Metodología y fuentes</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/que-es-dolar-blue', '¿Qué es el Dólar Blue?', '¿Qué es el Dólar Blue?', 'Guía completa sobre el dólar blue en Bolivia: qué es, cómo funciona y por qué es importante.', [])
  },
  '/cotiza-dolar-paralelo': {
    title: 'Cotiza el Dólar Paralelo en Bolivia | Cotización en Tiempo Real',
    description: 'Cotiza el dólar paralelo en Bolivia con datos cada 15 min. Cotización del dólar blue, tipo de cambio paralelo y precio actual. Gratis y sin registro.',
    canonical: BASE_URL + '/cotiza-dolar-paralelo',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="cotiza-dolar-paralelo">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Cómo cotizar el dólar paralelo en Bolivia</h1>
    <p class="text-base text-gray-600">Cotización del dólar paralelo (dólar blue): compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por USD. Actualizada cada 15 minutos con datos P2P (USDT).</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/dolar-paralelo-bolivia-en-vivo" class="text-blue-600 font-medium">Dólar paralelo en vivo</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/cotiza-dolar-paralelo', 'Cotiza Dólar Paralelo', 'Cotiza el Dólar Paralelo en Bolivia', 'Cotización del dólar paralelo (dólar blue) actualizada cada 15 minutos con datos de Binance P2P.', [])
  },
  '/preguntas-frecuentes': {
    title: 'Preguntas Frecuentes Dólar Blue Bolivia | FAQ Tipo de Cambio',
    description: 'Preguntas frecuentes sobre el dólar blue en Bolivia. Qué es, cómo funciona, Binance P2P, diferencia con el oficial y más. Guía actualizada.',
    canonical: BASE_URL + '/preguntas-frecuentes',
    shell: `
<main class="max-w-4xl mx-auto px-4 py-8" data-seo-shell="preguntas-frecuentes">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Preguntas Frecuentes sobre el Dólar Blue</h1>
    <p class="text-base text-gray-600">Respuestas claras sobre el tipo de cambio paralelo en Bolivia: qué es el dólar blue, cómo se calcula y dónde ver la cotización actual.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Cotización actual</a>
      <a href="/que-es-dolar-blue" class="text-blue-600 font-medium">¿Qué es el dólar blue?</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => {
      const faq = {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: [
          { '@type': 'Question', name: '¿Qué es el dólar blue en Bolivia?', acceptedAnswer: { '@type': 'Answer', text: 'El dólar blue es el tipo de cambio del dólar estadounidense en el mercado paralelo boliviano, fuera del tipo oficial del Banco Central.' } },
          { '@type': 'Question', name: '¿Cada cuánto se actualiza la cotización?', acceptedAnswer: { '@type': 'Answer', text: 'En Bolivia Blue la cotización se actualiza cada 15 minutos con datos de ofertas públicas en Binance P2P (USDT/BOB).' } },
          { '@type': 'Question', name: '¿De dónde salen los datos?', acceptedAnswer: { '@type': 'Answer', text: 'Procesamos ofertas de compra y venta en Binance P2P y calculamos la mediana para estimar el precio del mercado paralelo.' } }
        ]
      };
      return buildStaticJsonLd('/preguntas-frecuentes', 'Preguntas Frecuentes', 'Preguntas Frecuentes sobre el Dólar Blue', 'Respuestas claras sobre el tipo de cambio paralelo en Bolivia.', [faq]);
    }
  },
  '/comparacion': {
    title: 'Dólar Blue vs. Dólar Oficial en Bolivia',
    description: 'Compara el dólar blue con el tipo de cambio oficial del BCB y consulta las diferencias entre ambas cotizaciones en Bolivia.',
    canonical: BASE_URL + '/comparacion',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="comparacion">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Dólar Blue vs. Dólar Oficial</h1>
    <p class="text-base text-gray-600 max-w-2xl mx-auto">Compara el dólar blue (mercado paralelo) con el tipo de cambio oficial del Banco Central de Bolivia (BCB) y entiende la diferencia entre ambas cotizaciones.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/fuente-de-datos" class="text-blue-600 font-medium">Metodología</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd(
      '/comparacion',
      'Comparación',
      'Dólar Blue vs. Dólar Oficial',
      'Compara el dólar blue con el tipo de cambio oficial del BCB y consulta las diferencias entre ambas cotizaciones en Bolivia.',
      []
    )
  },
  '/blog': {
    title: 'Blog | Bolivia Blue',
    description: 'Consulta guías, análisis y explicaciones sobre el dólar blue, el tipo de cambio y el mercado cambiario en Bolivia.',
    canonical: BASE_URL + '/blog',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="blog">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Blog</h1>
    <p class="text-base text-gray-600 max-w-2xl mx-auto">Guías y análisis sobre el dólar blue, el tipo de cambio y el mercado cambiario en Bolivia.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/noticias" class="text-blue-600 font-medium">Noticias</a>
      <a href="/comparacion" class="text-blue-600 font-medium">Comparación</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/comprar-dolares" class="text-blue-600 font-medium">Guía de compra y venta de USDT</a>
      <a href="/fuente-de-datos" class="text-blue-600 font-medium">Metodología y fuentes</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd(
      '/blog',
      'Blog',
      'Guías y Análisis',
      'Consulta guías, análisis y explicaciones sobre el dólar blue, el tipo de cambio y el mercado cambiario en Bolivia.',
      []
    )
  },
  '/noticias': {
    title: 'Noticias del Dólar y Tipo de Cambio en Bolivia',
    description: 'Consulta noticias y actualizaciones sobre el dólar, el tipo de cambio y el mercado cambiario en Bolivia.',
    canonical: BASE_URL + '/noticias',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="noticias">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Noticias del Dólar en Bolivia</h1>
    <p class="text-base text-gray-600 max-w-2xl mx-auto">Noticias y actualizaciones sobre el dólar, el tipo de cambio y el mercado cambiario en Bolivia.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/blog" class="text-blue-600 font-medium">Blog</a>
      <a href="/comparacion" class="text-blue-600 font-medium">Comparación</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd(
      '/noticias',
      'Noticias',
      'Noticias del Dólar en Bolivia',
      'Consulta noticias y actualizaciones sobre el dólar, el tipo de cambio y el mercado cambiario en Bolivia.',
      []
    )
  },
  '/euro-a-boliviano': {
    title: 'Euro Blue Bolivia | EUR a BOB (Mercado Paralelo)',
    description: 'Euro blue en Bolivia: EUR a BOB derivado vía USDT en P2P. Cotización, conversor y metodología. No es tipo oficial ni de ventanilla.',
    canonical: BASE_URL + '/euro-a-boliviano',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="euro-a-boliviano">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Euro Blue Bolivia – EUR a BOB</h1>
    <p class="text-base text-gray-700 max-w-2xl mx-auto">Euro blue hoy: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por EUR. Derivado vía USDT (P2P), no es una cotización de efectivo observada directamente.</p>
    <p class="text-sm text-gray-600">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a> · <a href="/calculadora">Calculadora</a></p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Dólar blue</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/real-a-boliviano" class="text-blue-600 font-medium">Real a boliviano</a>
      <a href="/peso-a-boliviano" class="text-blue-600 font-medium">Peso colombiano</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/euro-a-boliviano', 'Euro a Boliviano', 'Euro Blue Bolivia – EUR a BOB', 'Euro blue en Bolivia derivado vía USDT. No es tipo oficial ni de ventanilla.', [])
  },
  '/real-a-boliviano': {
    title: 'Real Blue Bolivia | BRL a BOB (Mercado Paralelo)',
    description: 'Real brasileño blue en Bolivia: BRL a BOB derivado vía USDT en P2P. Cotización y conversiones de referencia.',
    canonical: BASE_URL + '/real-a-boliviano',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="real-a-boliviano">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Real Blue Bolivia – BRL a BOB</h1>
    <p class="text-base text-gray-700 max-w-2xl mx-auto">Real blue hoy: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por BRL. Derivado vía USDT, no es una cotización de ventanilla.</p>
    <p class="text-sm text-gray-600">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a></p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/euro-a-boliviano" class="text-blue-600 font-medium">Euro blue</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/real-a-boliviano', 'Real a Boliviano', 'Real Blue Bolivia – BRL a BOB', 'Real brasileño blue en Bolivia derivado vía USDT.', [])
  },
  '/peso-a-boliviano': {
    title: 'Peso colombiano a boliviano | COP a BOB paralelo (vía USDT)',
    description: 'COP a BOB en Bolivia: peso colombiano paralelo derivado de USDT/COP (P2P o spot). Nunca un multiplicador fijo.',
    canonical: BASE_URL + '/peso-a-boliviano',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="peso-a-boliviano">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Peso colombiano a boliviano – COP a BOB</h1>
    <p class="text-base text-gray-700 max-w-2xl mx-auto">1.000 COP ≈ compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs. Derivado de USDT/COP en vivo (P2P o spot USDTCOP), nunca un tipo inventado.</p>
    <p class="text-sm text-gray-600">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a> · <a href="/calculadora">Calculadora</a></p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Dólar blue</a>
      <a href="/euro-a-boliviano" class="text-blue-600 font-medium">Euro blue</a>
      <a href="/real-a-boliviano" class="text-blue-600 font-medium">Real a boliviano</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/peso-a-boliviano', 'Peso a Boliviano', 'Peso colombiano a boliviano – COP a BOB', 'COP a BOB derivado vía USDT. No es tipo oficial ni de ventanilla.', [])
  },
  '/sol-a-boliviano': {
    title: 'Sol peruano a boliviano | PEN a BOB paralelo (vía USDT)',
    description: 'PEN a BOB en Bolivia: sol peruano paralelo derivado de USDT/PEN (P2P o spot). Nunca un multiplicador fijo.',
    canonical: BASE_URL + '/sol-a-boliviano',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="sol-a-boliviano">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Sol peruano a boliviano – PEN a BOB</h1>
    <p class="text-base text-gray-700 max-w-2xl mx-auto">Sol peruano hoy: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por PEN. Derivado de USDT/PEN en vivo (P2P o spot USDTPEN), nunca un tipo inventado.</p>
    <p class="text-sm text-gray-600">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a> · <a href="/calculadora">Calculadora</a></p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Dólar blue</a>
      <a href="/euro-a-boliviano" class="text-blue-600 font-medium">Euro blue</a>
      <a href="/peso-a-boliviano" class="text-blue-600 font-medium">Peso colombiano</a>
      <a href="/peso-argentino-a-boliviano" class="text-blue-600 font-medium">Peso argentino</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/sol-a-boliviano', 'Sol a Boliviano', 'Sol peruano a boliviano – PEN a BOB', 'PEN a BOB derivado vía USDT. No es tipo oficial ni de ventanilla.', [])
  },
  '/peso-argentino-a-boliviano': {
    title: 'Peso argentino a boliviano | ARS a BOB paralelo (vía USDT)',
    description: 'ARS a BOB en Bolivia: peso argentino paralelo derivado de USDT/ARS (P2P o spot). Nunca un multiplicador fijo.',
    canonical: BASE_URL + '/peso-argentino-a-boliviano',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="peso-argentino-a-boliviano">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Peso argentino a boliviano – ARS a BOB</h1>
    <p class="text-base text-gray-700 max-w-2xl mx-auto">1.000 ARS ≈ compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs. Derivado de USDT/ARS en vivo (P2P o spot USDTARS), nunca un tipo inventado.</p>
    <p class="text-sm text-gray-600">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a> · <a href="/calculadora">Calculadora</a></p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Dólar blue</a>
      <a href="/euro-a-boliviano" class="text-blue-600 font-medium">Euro blue</a>
      <a href="/peso-a-boliviano" class="text-blue-600 font-medium">Peso colombiano</a>
      <a href="/sol-a-boliviano" class="text-blue-600 font-medium">Sol peruano</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/peso-argentino-a-boliviano', 'Peso argentino a Boliviano', 'Peso argentino a boliviano – ARS a BOB', 'ARS a BOB derivado vía USDT. No es tipo oficial ni de ventanilla.', [])
  },
  '/peso-chileno-a-boliviano': {
    title: 'Peso chileno a boliviano | CLP a BOB paralelo (vía USDT)',
    description: 'CLP a BOB en Bolivia: peso chileno paralelo derivado de USDT/CLP (P2P o spot). Nunca un multiplicador fijo.',
    canonical: BASE_URL + '/peso-chileno-a-boliviano',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="peso-chileno-a-boliviano">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">Peso chileno a boliviano – CLP a BOB</h1>
    <p class="text-base text-gray-700 max-w-2xl mx-auto">1.000 CLP ≈ compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs. Derivado de USDT/CLP en vivo (P2P o spot USDTCLP), nunca un tipo inventado.</p>
    <p class="text-sm text-gray-600">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a> · <a href="/calculadora">Calculadora</a></p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Dólar blue</a>
      <a href="/euro-a-boliviano" class="text-blue-600 font-medium">Euro blue</a>
      <a href="/peso-a-boliviano" class="text-blue-600 font-medium">Peso colombiano</a>
      <a href="/sol-a-boliviano" class="text-blue-600 font-medium">Sol peruano</a>
      <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/peso-chileno-a-boliviano', 'Peso chileno a Boliviano', 'Peso chileno a boliviano – CLP a BOB', 'CLP a BOB derivado vía USDT. No es tipo oficial ni de ventanilla.', [])
  },
  '/prensa': {
    title: 'Prensa Bolivia Blue | Kit de medios, citas y datos',
    description: 'Recursos gratis para periodistas: cómo citar el dólar blue, badge SVG, widget embed, CSV histórico y metodología.',
    canonical: BASE_URL + '/prensa',
    shell: `
<main class="max-w-3xl mx-auto px-4 py-8" data-seo-shell="prensa">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">Datos y recursos para prensa</h1>
    <p class="text-base text-gray-700 max-w-2xl mx-auto">Recursos para medios: consultá el <a href="/prensa#corte-informativo" class="text-blue-600 font-medium">corte informativo con hora de observación</a> antes de citar valores. Referencia digital P2P USDT/BOB usada como referencia del USD; no es una cotización de dólares físicos ni el tipo oficial del BCB.</p>
    <p class="text-sm text-gray-600 max-w-2xl mx-auto">CSV 30 días: <a href="/api/historical-data.csv?range=30d" class="text-blue-600 font-medium">descargar CSV</a>. Metodología: <a href="/fuente-de-datos" class="text-blue-600 font-medium">fuente de datos</a>. Widget: <a href="/widget" class="text-blue-600 font-medium">embed</a>. Iframe: <a href="/embed.html" class="text-blue-600 font-medium">embed.html</a>.</p>
    <section id="corte-informativo" class="space-y-3 text-left"><h2 class="text-2xl font-bold">Corte informativo para citar</h2><p>Una lectura fechada P2P USDT/BOB, no un cierre diario. El desglose por plataforma se muestra cuando fue guardado con el registro. La ausencia de ese desglose no equivale a cero plataformas consultadas.</p><p>Conservá la hora de observación y la unidad. Compra y venta son campos del recolector, no una oferta ejecutable de dólares físicos. Los registros sin procedencia no prueban comparabilidad de fuentes o método ni una tendencia diaria o semanal.</p><p>La vista interactiva permite copiar el corte y descargarlo como texto o JSON. El <a href="/datos-historicos">gráfico histórico</a> y las <a href="/api/historical-data.json?range=30d">descargas JSON</a> sirven para análisis exploratorio con esos límites.</p></section>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/api-docs" class="text-blue-600 font-medium">API</a>
      <a href="/fuente-de-datos" class="text-blue-600 font-medium">Metodología</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/prensa', 'Prensa', 'Kit de prensa Bolivia Blue', 'Recursos para periodistas: citas, badge, widget y datos históricos del dólar blue.', [])
  },
  '/guia-dinero-bolivia': {
    title: 'Guía de dinero para viajeros en Bolivia 2026 | Efectivo, ATM y dólar blue',
    description: 'Cómo manejar dinero en Bolivia en 2026: efectivo USD, tarjetas, cajeros y dólar blue con tasas en vivo. No es la guía de 6,96 de 2024.',
    canonical: BASE_URL + '/guia-dinero-bolivia',
    shell: `
<main class="max-w-3xl mx-auto px-4 py-8" data-seo-shell="guia-dinero-bolivia">
  <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">Guía de dinero para viajeros en Bolivia (2026)</h1>
  <p class="text-base text-gray-700 mt-3">Dólar blue hoy: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por USD. Lectura: <time data-live-when datetime="">—</time>. 100 USD ≈ <span data-live-usd100>—</span> Bs (compra P2P, no ventanilla).</p>
  <p class="text-sm text-gray-600 mt-2">Efectivo USD impecable, tarjetas como respaldo, cajeros que no pagan el paralelo, y Binance P2P si te quedás semanas. El oficial ya no está clavado en 6,96.</p>
  <nav class="flex flex-wrap gap-3 mt-4" aria-label="Enlaces">
    <a href="/" class="text-blue-600 font-medium">Inicio</a>
    <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
    <a href="/calculadora" class="text-blue-600 font-medium">Calculadora</a>
    <a href="/binance-p2p-bolivia" class="text-blue-600 font-medium">Binance P2P</a>
    <a href="/bolivia-money-guide" class="text-blue-600 font-medium">English</a>
  </nav>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/guia-dinero-bolivia', 'Guía de dinero', 'Guía de dinero para viajeros en Bolivia (2026)', 'Efectivo, tarjetas, cajeros y referencia P2P USDT/BOB; consultar la hora de lectura.', [])
  },
  '/bolivia-money-guide': {
    title: 'Bolivia Money Guide for Travelers 2026 | Cash, ATMs & Blue Dollar',
    description: 'How to handle money in Bolivia in 2026: USD cash, cards, ATMs, and the blue dollar with live rates — not leftover 2024 6.96 advice.',
    canonical: BASE_URL + '/bolivia-money-guide',
    shell: `
<main class="max-w-3xl mx-auto px-4 py-8" data-seo-shell="bolivia-money-guide">
  <h1 class="text-3xl sm:text-4xl font-bold text-gray-900">The Bolivia money guide for travelers (2026)</h1>
  <p class="text-base text-gray-700 mt-3">Blue dollar today: buy <span data-live-buy>—</span> · sell <span data-live-sell>—</span> Bs per USD. Reading: <time data-live-when datetime="">—</time>. 100 USD ≈ <span data-live-usd100>—</span> Bs (P2P buy, not a cash desk).</p>
  <p class="text-sm text-gray-600 mt-2">Pristine USD cash, cards as backup, ATMs that do not pay the parallel rate, and Binance P2P if you stay weeks. The official rate is no longer stuck at 6.96.</p>
  <nav class="flex flex-wrap gap-3 mt-4" aria-label="Links">
    <a href="/" class="text-blue-600 font-medium">Home</a>
    <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Blue dollar today</a>
    <a href="/calculadora" class="text-blue-600 font-medium">Calculator</a>
    <a href="/binance-p2p-bolivia" class="text-blue-600 font-medium">Binance P2P</a>
    <a href="/guia-dinero-bolivia" class="text-blue-600 font-medium">Español</a>
  </nav>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/bolivia-money-guide', 'Money guide', 'The Bolivia money guide for travelers (2026)', 'Cash, cards, ATMs, and the P2P USDT/BOB reference; check the observation time.', [])
  },
  '/api-docs': {
    title: 'API del Dólar Blue Bolivia | Documentación Completa',
    description: 'Documentación de la API gratuita del dólar blue en Bolivia: tasas actuales, histórico y noticias vía REST.',
    canonical: BASE_URL + '/api-docs',
    shell: `
<main class="max-w-5xl mx-auto px-4 py-8" data-seo-shell="api-docs">
  <div class="text-center space-y-4 mb-8">
    <h1 class="text-3xl sm:text-5xl font-bold text-gray-900">API del Dólar Blue Bolivia</h1>
    <p class="text-base text-gray-600 max-w-2xl mx-auto">API REST para tasas P2P de referencia (USDT/BOB), histórico y noticias. Sin autenticación para el endpoint público de cotización.</p>
    <nav class="flex flex-wrap justify-center gap-3 mt-4" aria-label="Enlaces relacionados">
      <a href="/" class="text-blue-600 font-medium">Inicio</a>
      <a href="/dolar-blue-hoy" class="text-blue-600 font-medium">Dólar blue hoy</a>
      <a href="/datos-historicos" class="text-blue-600 font-medium">Datos históricos</a>
      <a href="/prensa" class="text-blue-600 font-medium">Prensa</a>
    </nav>
  </div>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/api-docs', 'API', 'API del Dólar Blue Bolivia', 'Documentación de la API pública de cotización del dólar blue.', [])
  },
  '/dolar-blue-santa-cruz': {
    title: 'Dólar Blue Santa Cruz Hoy | Paralelo Bolivia',
    description: 'Dólar blue en Santa Cruz: misma mediana nacional P2P (USDT), usada como referencia local. Actualizada cada 15 min.',
    canonical: BASE_URL + '/dolar-blue-santa-cruz',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="dolar-blue-santa-cruz">
  <h1 class="text-3xl font-bold text-gray-900">Dólar Blue Santa Cruz Hoy</h1>
  <p class="text-base text-gray-600 mt-3">Referencia del paralelo para Santa Cruz: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por USD. Misma mediana nacional P2P, no es un precio de ventanilla local.</p>
  <p class="text-sm text-gray-700 mt-2">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a>.</p>
  <nav class="flex flex-wrap gap-3 mt-4" aria-label="Enlaces"><a href="/" class="text-blue-600">Inicio</a><a href="/dolar-blue-hoy" class="text-blue-600">Dólar blue hoy</a><a href="/calculadora" class="text-blue-600">Calculadora</a><a href="/dolar-blue-la-paz" class="text-blue-600">La Paz</a><a href="/dolar-blue-cochabamba" class="text-blue-600">Cochabamba</a></nav>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/dolar-blue-santa-cruz', 'Dólar blue Santa Cruz', 'Dólar Blue Santa Cruz Hoy', 'Cotización paralela nacional como referencia para Santa Cruz.', [])
  },
  '/dolar-blue-la-paz': {
    title: 'Dólar Blue La Paz Hoy | Paralelo Bolivia',
    description: 'Dólar blue en La Paz: misma mediana nacional P2P (USDT), usada como referencia local. Actualizada cada 15 min.',
    canonical: BASE_URL + '/dolar-blue-la-paz',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="dolar-blue-la-paz">
  <h1 class="text-3xl font-bold text-gray-900">Dólar Blue La Paz Hoy</h1>
  <p class="text-base text-gray-600 mt-3">Referencia del paralelo para La Paz: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por USD. Misma mediana nacional P2P, no es un precio de ventanilla local.</p>
  <p class="text-sm text-gray-700 mt-2">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a>.</p>
  <nav class="flex flex-wrap gap-3 mt-4" aria-label="Enlaces"><a href="/" class="text-blue-600">Inicio</a><a href="/dolar-blue-hoy" class="text-blue-600">Dólar blue hoy</a><a href="/calculadora" class="text-blue-600">Calculadora</a><a href="/dolar-blue-santa-cruz" class="text-blue-600">Santa Cruz</a><a href="/dolar-blue-cochabamba" class="text-blue-600">Cochabamba</a></nav>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/dolar-blue-la-paz', 'Dólar blue La Paz', 'Dólar Blue La Paz Hoy', 'Cotización paralela nacional como referencia para La Paz.', [])
  },
  '/dolar-blue-cochabamba': {
    title: 'Dólar Blue Cochabamba Hoy | Paralelo Bolivia',
    description: 'Dólar blue en Cochabamba: misma mediana nacional P2P (USDT), usada como referencia local. Actualizada cada 15 min.',
    canonical: BASE_URL + '/dolar-blue-cochabamba',
    shell: `
<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="dolar-blue-cochabamba">
  <h1 class="text-3xl font-bold text-gray-900">Dólar Blue Cochabamba Hoy</h1>
  <p class="text-base text-gray-600 mt-3">Referencia del paralelo para Cochabamba: compra <span data-live-buy>—</span> · venta <span data-live-sell>—</span> Bs por USD. Misma mediana nacional P2P, no es un precio de ventanilla local.</p>
  <p class="text-sm text-gray-700 mt-2">Lectura: <time data-live-when datetime="">—</time> (hora de Bolivia). <a href="/fuente-de-datos">Metodología</a>.</p>
  <nav class="flex flex-wrap gap-3 mt-4" aria-label="Enlaces"><a href="/" class="text-blue-600">Inicio</a><a href="/dolar-blue-hoy" class="text-blue-600">Dólar blue hoy</a><a href="/calculadora" class="text-blue-600">Calculadora</a><a href="/dolar-blue-santa-cruz" class="text-blue-600">Santa Cruz</a><a href="/dolar-blue-la-paz" class="text-blue-600">La Paz</a></nav>
</main>`.replace(/\n/g, '').trim(),
    getJsonLd: () => buildStaticJsonLd('/dolar-blue-cochabamba', 'Dólar blue Cochabamba', 'Dólar Blue Cochabamba Hoy', 'Cotización paralela nacional como referencia para Cochabamba.', [])
  }
};

function englishAlternateUrl(canonical) {
  if (!canonical) return canonical;
  if (/[?&]lang=en(?:&|$)/.test(canonical)) return canonical;
  return canonical.includes('?') ? `${canonical}&lang=en` : `${canonical}?lang=en`;
}

function upsertHreflang(html, esUrl, enUrl) {
  let out = html;
  if (/rel="alternate" hreflang="es"/i.test(out)) {
    out = out.replace(/<link rel="alternate" hreflang="es" href="[^"]*"/i, `<link rel="alternate" hreflang="es" href="${esUrl}"`);
    out = out.replace(/<link rel="alternate" hreflang="en" href="[^"]*"/i, `<link rel="alternate" hreflang="en" href="${enUrl}"`);
    out = out.replace(/<link rel="alternate" hreflang="x-default" href="[^"]*"/i, `<link rel="alternate" hreflang="x-default" href="${esUrl}"`);
    return out;
  }
  return out.replace(
    /(<link rel="canonical" href="[^"]*"\s*\/?>)/i,
    `$1\n    <link rel="alternate" hreflang="es" href="${esUrl}" />\n    <link rel="alternate" hreflang="en" href="${enUrl}" />\n    <link rel="alternate" hreflang="x-default" href="${esUrl}" />`
  );
}

function replaceMeta(html, routePath) {
  const r = ROUTES[routePath];
  if (!r) return html;
  const isGuide = ['/guia-dinero-bolivia', '/bolivia-money-guide'].includes(routePath);
  const esUrl = isGuide ? BASE_URL + '/guia-dinero-bolivia' : r.canonical;
  const enUrl = isGuide ? BASE_URL + '/bolivia-money-guide' : englishAlternateUrl(r.canonical);
  let out = html;
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${r.title}</title>`);
  out = out.replace(/<meta name="title" content="[^"]*"/i, `<meta name="title" content="${r.title.replace(/"/g, '&quot;')}"`);
  out = out.replace(/<meta name="description" content="[^"]*"/i, `<meta name="description" content="${r.description.replace(/"/g, '&quot;')}"`);
  out = out.replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${r.canonical}"`);
  out = upsertHreflang(out, esUrl, enUrl);
  const en = routePath === '/bolivia-money-guide';
  out = out.replace(/<html lang="[^"]*"/i, `<html lang="${en ? 'en' : 'es'}"`);
  out = out.replace(/<meta name="language" content="[^"]*"/i, `<meta name="language" content="${en ? 'English' : 'Spanish'}"`);
  out = out.replace(/<meta property="og:locale" content="[^"]*"/i, `<meta property="og:locale" content="${en ? 'en_US' : 'es_BO'}"`);
  out = out.replace(/<meta property="og:locale:alternate" content="[^"]*"/i, `<meta property="og:locale:alternate" content="${en ? 'es_BO' : 'en_US'}"`);
  out = out.replace(/<meta property="og:title" content="[^"]*"/i, `<meta property="og:title" content="${r.title.replace(/"/g, '&quot;')}"`);
  out = out.replace(/<meta property="og:description" content="[^"]*"/i, `<meta property="og:description" content="${r.description.replace(/"/g, '&quot;')}"`);
  out = out.replace(/<meta property="og:url" content="[^"]*"/i, `<meta property="og:url" content="${r.canonical}"`);
  out = out.replace(/<meta name="twitter:title" content="[^"]*"/i, `<meta name="twitter:title" content="${r.title.replace(/"/g, '&quot;')}"`);
  out = out.replace(/<meta name="twitter:description" content="[^"]*"/i, `<meta name="twitter:description" content="${r.description.replace(/"/g, '&quot;')}"`);
  out = out.replace(/<meta name="twitter:url" content="[^"]*"/i, `<meta name="twitter:url" content="${r.canonical}"`);
  return out;
}

function injectRootShell(html, shell) {
  const rootOpen = '<div id="root">';
  const rootClose = '</div>';
  const emptyRoot = rootOpen + rootClose;
  const withShell = rootOpen + shell + rootClose;
  return html.replace(emptyRoot, withShell);
}

/** Insert route-specific JSON-LD script(s) before </head>. Minimal; React may add more after hydrate. */
function injectStaticJsonLd(html, routePath) {
  const r = ROUTES[routePath];
  if (!r || !r.getJsonLd) return html;
  const schemas = r.getJsonLd();
  const scripts = schemas.map((s) => '<script type="application/ld+json" data-rh="true">' + JSON.stringify(s).replace(/</g, '\\u003c') + '</script>').join('\n    ');
  return html.replace('</head>', '    <!-- SEO Phase 5: static JSON-LD for crawlability -->\n    ' + scripts + '\n  </head>');
}

async function main() {
  const indexPath = path.join(DIST, 'index.html');
  if (!fs.existsSync(indexPath)) {
    console.warn('[inject-seo-shell] dist/index.html not found; run vite build first.');
    process.exit(0);
    return;
  }

  const { normalizeHomeRatePayload, DOLLAR_SEARCH_PAGES } = await import('../src/utils/dollarRateSearchCopy.js');
  let dollarSnapshot = null;
  try {
    const live = await fetchLiveRate();
    dollarSnapshot = normalizeHomeRatePayload(live.rawPayload || live);
    const ok = applyLiveRatesToRoutes(live.buy, live.sell, live.updatedAt, {
      buyEur: live.buyEur,
      sellEur: live.sellEur,
      buyBrl: live.buyBrl,
      sellBrl: live.sellBrl,
      buyCop: live.buyCop,
      sellCop: live.sellCop,
      eurUpdatedAt: live.eurUpdatedAt,
    });
    if (ok) {
      console.log(`[inject-seo-shell] Injected live buy/sell into SEO meta + shells (${live.source})`);
    } else {
      console.warn('[inject-seo-shell] Rate payload missing buy/sell; using static meta');
    }
  } catch (err) {
    console.warn('[inject-seo-shell] Could not fetch live rate (using static meta):', err.message);
  }

  const { snapshot, hasBoard, bestSnapshot } = require('../../shared/dollarSnapshot.cjs');
  let saved = snapshot(dollarSnapshot?.homeSourceRate);
  if (!hasBoard(saved) && process.env.VERCEL_ENV === 'production') {
    const backup = await fetchJson(BASE_URL + '/api/historical-data?feature=dollar-snapshot');
    saved = bestSnapshot([saved, backup]);
    if (!hasBoard(saved)) throw new Error('Refusing to publish an empty dollar or BCB fallback');
  }
  // The static document may outlive its data. Only the edge can assert freshness.
  if (saved) dollarSnapshot = normalizeHomeRatePayload({ ...saved, is_stale: true });

  const originalHtml = fs.readFileSync(indexPath, 'utf8');

  // 1) Home (/) – inject shell + static JSON-LD into root index
  const home = ROUTES['/'];
  let homeHtml = replaceMeta(originalHtml, '/');
  homeHtml = injectRootShell(homeHtml, home.shell);
  homeHtml = injectStaticJsonLd(homeHtml, '/');
  fs.writeFileSync(indexPath, homeHtml, 'utf8');
  console.log('[inject-seo-shell] Injected SEO shell + JSON-LD for / into dist/index.html');

  const { renderSourceCompositionPressLink } = await import('../../seo/dataDocumentationSeo.js');
  const { getContextualDiscovery } = await import('../src/data/contextualDiscovery.js');
  const { renderContextualDiscoveryLink } = await import('../../seo/contextualDiscoverySeo.js');
  for (const [route, language] of [['/guia-dinero-bolivia', 'es'], ['/bolivia-money-guide', 'en']]) {
    const cashGuidance = renderContextualDiscoveryLink(getContextualDiscovery(language).travelerReal);
    ROUTES[route].shell = ROUTES[route].shell.replace('<nav ', `${cashGuidance}<nav `);
  }

  const { renderArchiveHtml, reportFeedHead } = await import('../src/data/dailyEvidenceArchive.js');

  // 2) Other routes – write dist/<path>/index.html with route-specific meta, shell, and JSON-LD
  const otherPaths = [
    '/dolar-blue-hoy',
    '/dolar-paralelo-bolivia-en-vivo',
    '/cuanto-esta-dolar-bolivia',
    '/bolivian-blue',
    '/dolar-blue-santa-cruz',
    '/dolar-blue-la-paz',
    '/dolar-blue-cochabamba',
    '/que-es-dolar-blue',
    '/cotiza-dolar-paralelo',
    '/preguntas-frecuentes',
    '/comparacion',
    '/blog',
    '/noticias',
    '/euro-a-boliviano',
    '/real-a-boliviano',
    '/peso-a-boliviano',
    '/sol-a-boliviano',
    '/peso-argentino-a-boliviano',
    '/peso-chileno-a-boliviano',
    '/prensa',
    '/guia-dinero-bolivia',
    '/bolivia-money-guide',
    '/api-docs',
  ];
  for (const routePath of otherPaths) {
    const r = ROUTES[routePath];
    if (!r) continue;
    let routeHtml = replaceMeta(originalHtml, routePath);
    const shell = routePath === '/prensa'
      ? r.shell.replace('</section>', `</section>${renderArchiveHtml()}${renderSourceCompositionPressLink('es')}`)
      : r.shell;
    if (routePath === '/prensa') routeHtml = routeHtml.replace('</head>', reportFeedHead() + '</head>');
    routeHtml = injectRootShell(routeHtml, shell);
    routeHtml = injectStaticJsonLd(routeHtml, routePath);
    const dir = path.join(DIST, routePath.slice(1));
    fs.mkdirSync(dir, { recursive: true });
    const outPath = path.join(dir, 'index.html');
    fs.writeFileSync(outPath, routeHtml, 'utf8');
    console.log(`[inject-seo-shell] Wrote ${outPath}`);
  }

  // Calculator identity, presets and guidance share the same model as React.
  const { renderPressStories } = await import('../../frontend/src/data/pressStories.js');
  const pressPath = path.join(DIST, 'prensa', 'index.html');
  fs.writeFileSync(pressPath, fs.readFileSync(pressPath, 'utf8').replace('</main>', renderPressStories() + '</main>'), 'utf8');
  const { renderQrCardHtml, renderSantaCruzHtml } = await import('../../seo/paymentToolsSeo.js');
  for (const [route, render] of [['comparar-qr-tarjeta', renderQrCardHtml], ['dolar-blue-santa-cruz', renderSantaCruzHtml]]) {
    const dir = path.join(DIST, route); fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), render(originalHtml), 'utf8');
  }
  const { renderCashCardHtml } = await import('../../seo/cashCardSeo.js');
  const cashCardDir = path.join(DIST, 'efectivo-o-tarjeta-bolivia');
  fs.mkdirSync(cashCardDir, { recursive: true });
  fs.writeFileSync(path.join(cashCardDir, 'index.html'), renderCashCardHtml(originalHtml), 'utf8');

  const { renderCalculatorHtml } = await import('../../seo/calculatorSeo.js');
  const calculatorDir = path.join(DIST, 'calculadora');
  fs.mkdirSync(calculatorDir, { recursive: true });
  fs.writeFileSync(path.join(calculatorDir, 'index.html'), renderCalculatorHtml(originalHtml), 'utf8');
  console.log('[inject-seo-shell] Wrote shared calculator shell');

  // Reuse the request-time renderer so the default built guide has identical content.
  const { renderBuyGuideHtml } = await import('../../seo/buyGuideSeo.js');
  const buyGuideDir = path.join(DIST, 'comprar-dolares');
  fs.mkdirSync(buyGuideDir, { recursive: true });
  fs.writeFileSync(path.join(buyGuideDir, 'index.html'), renderBuyGuideHtml(originalHtml), 'utf8');
  console.log('[inject-seo-shell] Wrote shared buy/sell guide shell');

  // Initial comparison and request-time locale variants share the reviewed React data.
  const { renderPlatformComparisonHtml } = await import('../../seo/platformComparisonSeo.js');
  const comparisonDir = path.join(DIST, 'plataformas');
  fs.mkdirSync(comparisonDir, { recursive: true });
  fs.writeFileSync(path.join(comparisonDir, 'index.html'), renderPlatformComparisonHtml(originalHtml), 'utf8');
  console.log('[inject-seo-shell] Wrote shared platform comparison shell');

  // BRL has no invented build-time quote; its renderer is shared with request-time locale variants.
  const { renderRealConversionHtml } = await import('../../seo/realConversionSeo.js');
  const realDir = path.join(DIST, 'real-a-boliviano');
  fs.mkdirSync(realDir, { recursive: true });
  fs.writeFileSync(path.join(realDir, 'index.html'), renderRealConversionHtml(originalHtml), 'utf8');

  // A built EUR quote would age until the next deploy. Request-time middleware
  // supplies the dated observation; the static fallback must stay unavailable.
  const { renderNeighborHtml, NEIGHBOR_FIAT_LIST } = await import('../../seo/neighborSeo.js');
  for (const config of NEIGHBOR_FIAT_LIST) {
    const file = path.join(DIST, config.path.slice(1), 'index.html');
    fs.writeFileSync(file, renderNeighborHtml(originalHtml, config), 'utf8');
  }
  const { renderEuroRateHtml } = await import('../../seo/euroRateSeo.js');
  const euroDir = path.join(DIST, 'euro-a-boliviano');
  fs.mkdirSync(euroDir, { recursive: true });
  fs.writeFileSync(path.join(euroDir, 'index.html'), renderEuroRateHtml(originalHtml), 'utf8');

  // The API reference uses the same endpoint contract as the interactive page.
  const { renderApiDocumentationHtml } = await import('../../seo/apiDocumentationSeo.js');
  const apiDocsDir = path.join(DIST, 'api-docs');
  fs.mkdirSync(apiDocsDir, { recursive: true });
  fs.writeFileSync(path.join(apiDocsDir, 'index.html'), renderApiDocumentationHtml(originalHtml), 'utf8');

  // Documentation content shares its editorial copy with the interactive pages.
  const { renderDataDocumentationHtml } = await import('../../seo/dataDocumentationSeo.js');
  for (const route of ['/fuente-de-datos', '/datos-historicos']) {
    const dir = path.join(DIST, route.slice(1));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), renderDataDocumentationHtml(originalHtml, route), 'utf8');
    console.log(`[inject-seo-shell] Wrote shared documentation shell ${route}`);
  }

  // About uses the same editorial copy before and after React loads.
  const { renderAboutHtml } = await import('../../seo/aboutSeo.js');
  const aboutDir = path.join(DIST, 'acerca-de');
  fs.mkdirSync(aboutDir, { recursive: true });
  fs.writeFileSync(path.join(aboutDir, 'index.html'), renderAboutHtml(originalHtml), 'utf8');

  const extraSpa = [
    ['/publicitar', 'Publicitar en Bolivia Blue', 'Opciones de publicidad en Bolivia Blue.'],
    ['/contacto', 'Contacto Bolivia Blue', 'Contacto y consultas sobre el dólar blue en Bolivia.'],
    ['/politica-de-privacidad', 'Política de privacidad', 'Política de privacidad de Bolivia Blue.'],
    ['/terminos', 'Términos y Condiciones', 'Términos y condiciones de uso de Bolivia Blue.'],
    ['/correcciones', 'Correcciones', 'Cómo reportar un error en Bolivia Blue.'],
    ['/politica-editorial', 'Política editorial', 'Política editorial de Bolivia Blue.'],
    ['/equipo', 'Equipo Bolivia Blue', 'Quién publica Bolivia Blue.'],
    ['/bancos', 'Dólar en bancos de Bolivia', 'Tipo de cambio oficial y bancos en Bolivia.'],
    ['/widget', 'Widget del dólar blue', 'Embebí la cotización de Bolivia Blue en tu sitio.'],
    ['/binance-p2p-bolivia', 'Binance P2P Bolivia', 'Cómo usar Binance P2P para el paralelo en Bolivia.'],
    ['/usdt-bolivia', 'USDT en Bolivia', 'USDT como referencia del dólar paralelo en Bolivia.'],
    ['/unsubscribe', 'Darse de baja', 'Cancelar suscripción de alertas de Bolivia Blue.'],
    ['/chat', 'Comunidad Bolivia Blue', 'Comentarios y comunidad sobre el dólar blue.'],
  ];
  for (const [routePath, title, description] of extraSpa) {
    const slug = routePath.slice(1);
    const shell = `<main class="max-w-7xl mx-auto px-4 py-8" data-seo-shell="${slug}"><h1 class="text-3xl font-bold text-gray-900">${title}</h1><p class="text-base text-gray-600 mt-3">${description}</p><nav class="flex flex-wrap gap-3 mt-4" aria-label="Enlaces"><a href="/" class="text-blue-600">Inicio</a><a href="/dolar-blue-hoy" class="text-blue-600">Dólar blue hoy</a><a href="/euro-a-boliviano" class="text-blue-600">Euro blue</a></nav></main>`;
    ROUTES[routePath] = {
      title,
      description,
      canonical: BASE_URL + routePath,
      shell,
      getJsonLd: () => buildStaticJsonLd(routePath, title, title, description, []),
    };
    let routeHtml = replaceMeta(originalHtml, routePath);
    routeHtml = injectRootShell(routeHtml, shell);
    routeHtml = injectStaticJsonLd(routeHtml, routePath);
    const dir = path.join(DIST, slug);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'index.html'), routeHtml, 'utf8');
    console.log(`[inject-seo-shell] Wrote extra SPA shell ${routePath}`);
  }

  // Write both languages once at build time. The lang=en rewrite selects
  // the English file without invoking a function on every visit.
  const { renderRateGuide, rateGuidePaths } = await import('../../seo/rateGuideSeo.js');
  for (const route of rateGuidePaths) {
    const dir = path.join(DIST, route.slice(1));
    fs.mkdirSync(dir, { recursive: true });
    // A directory index is served before conditional rewrites on Vercel.
    // Route both languages to named assets so the language rule runs first.
    fs.rmSync(path.join(dir, 'index.html'), { force: true });
    for (const lang of ['es', 'en']) {
      const filename = lang === 'en' ? 'english.html' : 'spanish.html';
      fs.writeFileSync(path.join(dir, filename), renderRateGuide(originalHtml, route, lang), 'utf8');
    }
  }

  const notFoundShell = `<main class="max-w-3xl mx-auto px-4 py-16 text-center" data-seo-shell="404"><h1 class="text-3xl font-bold text-gray-900">Página no encontrada</h1><p class="text-gray-600 mt-3">Esa URL no existe. Volvé al inicio o a la cotización del dólar blue hoy.</p><nav class="flex flex-wrap justify-center gap-3 mt-6"><a href="/" class="text-blue-600">Inicio</a><a href="/dolar-blue-hoy" class="text-blue-600">Dólar blue hoy</a><a href="/euro-a-boliviano" class="text-blue-600">Euro blue</a></nav></main>`;
  let notFoundHtml = originalHtml
    .replace(/<title>[^<]*<\/title>/i, '<title>Página no encontrada | Bolivia Blue</title>')
    .replace(/<meta name="description" content="[^"]*"/i, '<meta name="description" content="La página que buscás no existe en Bolivia Blue."')
    .replace(/<link rel="canonical" href="[^"]*"/i, `<link rel="canonical" href="${BASE_URL}/404"`)
    .replace(/<meta name="robots" content="[^"]*"/i, '<meta name="robots" content="noindex, follow"');
  notFoundHtml = injectRootShell(notFoundHtml, notFoundShell);
  fs.writeFileSync(path.join(DIST, '404.html'), notFoundHtml, 'utf8');
  console.log('[inject-seo-shell] Wrote dist/404.html');
  // A static fallback must never advertise a deploy-time quote as today's reading.
  const { TRAVELER_GUIDE_PATHS, renderTravelerGuideHtml } = await import('../../seo/travelerGuideSeo.js');
  for (const route of TRAVELER_GUIDE_PATHS) {
    const file = path.join(DIST, `${route.slice(1)}/index.html`);
    fs.writeFileSync(file, renderTravelerGuideHtml(fs.readFileSync(file, 'utf8'), route, null).html, 'utf8');
  }
  const { renderDollarRateHtml } = await import('../../seo/dollarRateSeo.js');
  const summary = process.env.VERCEL_ENV === 'production'
    ? await fetchJson(BASE_URL + '/api/daily-report?view=home-summary', 3500).then(data => data?.report).catch(() => null)
    : null;
  for (const route of Object.keys(DOLLAR_SEARCH_PAGES)) {
    const file = path.join(DIST, route === '/' ? 'index.html' : `${route.slice(1)}/index.html`);
    fs.writeFileSync(file, renderDollarRateHtml(fs.readFileSync(file, 'utf8'), route, dollarSnapshot, 'es', Date.now(), summary), 'utf8');
  }
}

module.exports = {
  BASE_URL,
  ROUTES,
  replaceMeta,
  injectRootShell,
  injectStaticJsonLd,
  buildStaticJsonLd,
  fetchLiveRate,
  applyLiveRatesToRoutes,
  fmtRate,
  fillLiveRateSlots,
  fmtCopThousand,
  main
};

if (require.main === module) {
  main().catch((err) => {
    console.error('[inject-seo-shell] Fatal:', err);
    process.exit(1);
  });
}

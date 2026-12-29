import { validObservationTime } from './observationTime.js';
import { sourceObservationModel, formatObservationRate } from './sourceObservation.js';
export { validObservationTime } from './observationTime.js';

/** Shared search and visible-answer copy for the primary dollar routes. */
export const DOLLAR_SEARCH_PAGES = {
  '/': 'home',
  '/cotiza-dolar-paralelo': 'cotiza',
  '/dolar-blue-hoy': 'dolar-blue-hoy',
  '/cuanto-esta-dolar-bolivia': 'cuanto',
  '/bolivian-blue': 'bolivian-blue',
};
const TITLES = {
  cotiza: { es: 'Cómo cotizar el dólar paralelo en Bolivia', en: 'How to compare parallel dollar quotes in Bolivia' },
  'bolivian-blue': { es: 'Bolivian Blue | Cómo leer compra y venta', en: 'Bolivian Blue | Reading buy and sell rates' },
  home: { es: 'Dólar Blue Bolivia', en: 'Bolivia Blue Dollar' },
  'dolar-blue-hoy': { es: 'Dólar Blue Hoy Bolivia', en: 'Blue Dollar Today Bolivia' },
  cuanto: { es: '¿Cuánto está el dólar en Bolivia?', en: 'How Much Is the Dollar in Bolivia?' },
};

function rateString(value) {
  if (typeof value !== 'number' && typeof value !== 'string') return null;
  if (typeof value === 'string' && !value.trim()) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 1 ? number.toFixed(2) : null;
}

/** Match the existing client aliases without coercing booleans or inventing timestamps. */
export function normalizeDollarRatePayload(data) {
  if (!data || typeof data !== 'object') return null;
  const buy = rateString(data.buy_bob_per_usd ?? data.buy);
  const sell = rateString(data.sell_bob_per_usd ?? data.sell);
  if (!buy || !sell) return null;
  const updatedAt = validObservationTime(data.updated_at_iso ?? data.t ?? data.updatedAt);
  return {
    buy, sell, updatedAt,
    isStale: data.is_stale === true || data.isStale === true,
    // Keep the original values for same-record median validation. Display rounding
    // must never become the evidence used to validate stored contributors.
    ...(data.source_observation ? { sourceRate: {
      buy: data.buy_bob_per_usd ?? data.buy,
      sell: data.sell_bob_per_usd ?? data.sell,
      updatedAt,
      source_observation: data.source_observation,
    } } : {}),
  };
}

/** Homepage evidence travels with the same API response, independent of P2P availability.
 * Keep raw numbers until the source and official provenance models validate them. */
export function normalizeHomeRatePayload(data) {
  const normalized = normalizeDollarRatePayload(data);
  if (!data || typeof data !== 'object') return normalized;
  return { ...normalized, homeSourceRate: {
    buy: data.buy_bob_per_usd ?? data.buy,
    sell: data.sell_bob_per_usd ?? data.sell,
    updatedAt: data.updated_at_iso ?? data.updatedAt ?? data.t,
    is_stale: data.is_stale === true || data.isStale === true,
    source_observation: data.source_observation,
    official_buy: data.official_buy,
    official_sell: data.official_sell,
    official_mid: data.official_mid,
    official_observation: data.official_observation,
  } };
}

export function buildDollarRateSearchCopy({ page = 'home', buy, sell, updatedAt, sourceRate = null, isStale = false, language = 'es', now = null } = {}) {
  const lang = language === 'en' ? 'en' : 'es';
  const es = lang === 'es';
  const buyStr = rateString(buy);
  const sellStr = rateString(sell);
  const hasRates = Boolean(buyStr && sellStr);
  const observedAt = hasRates ? validObservationTime(updatedAt) : null;
  // Match the existing client context's age rule. The caller supplies the clock only
  // for age comparison; it is never substituted for an observation timestamp.
  const stale = Boolean(isStale || (observedAt && Number.isFinite(now) && Math.floor((now - new Date(observedAt).getTime()) / 60000) > 45));
  const when = observedAt ? new Intl.DateTimeFormat(es ? 'es-BO' : 'en-US', {
    timeZone: 'America/La_Paz', year: '2-digit', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(observedAt)) : null;
  const baseTitle = (TITLES[page] || TITLES.home)[lang];
  const analyticsTitle = page === 'bolivian-blue' ? baseTitle : `${baseTitle} | Bolivia Blue`;
  // Search engines may cache a snippet much longer than the quote remains valid.
  // Keep transient prices in the timestamped page answer, not its title.
  const title = page === 'home'
    ? (es ? 'Dólar blue en Bolivia hoy | Compra, venta y cambio de $100' : 'Bolivia blue rate today | USD to BOB vs. official rate')
    : page === 'dolar-blue-hoy'
      ? (es ? 'Gráfico del dólar blue en Bolivia | Evolución diaria' : 'Bolivia blue dollar chart | Daily changes and history')
      : analyticsTitle;
  const observation = !hasRates
    ? (es ? 'Lectura P2P no disponible.' : 'P2P reading unavailable.')
    : when
      ? `${stale ? (es ? 'Última lectura disponible (desactualizada)' : 'Last available reading (stale)') : (es ? 'Lectura' : 'Observed')}: ${when} (Bolivia).`
      : `${stale ? (es ? 'Lectura desactualizada. ' : 'Stale reading. ') : ''}${es ? 'Hora de lectura no disponible.' : 'Observation time unavailable.'}`;
  const quote = hasRates
    ? (es ? `Referencia P2P USDT/BOB: compra Bs ${buyStr}, venta Bs ${sellStr}.` : `P2P USDT/BOB reference: buy Bs ${buyStr}, sell Bs ${sellStr}.`)
    : (es ? 'Referencia del dólar blue en Bolivia a partir de USDT/BOB P2P.' : 'Bolivia blue dollar reference based on P2P USDT/BOB.');
  const qualification = es ? 'No es cotización de efectivo.' : 'Not a cash quote.';
  const quoteDescription = `${quote} ${observation} ${qualification}`;
  const description = page === 'dolar-blue-hoy'
    ? (es ? 'Seguí la evolución del dólar blue en Bolivia. Revisá el gráfico, la hora de cada lectura P2P y los datos históricos de compra y venta.' : 'Track Bolivia’s blue dollar on the chart. Check observation times and compare historical P2P buy and sell rates.')
    : page === 'cotiza'
    ? (es ? 'Compará dos ofertas de dólar paralelo en Bolivia. Ingresá el precio por USDT y las comisiones para ver cuánto pagás o recibís en bolivianos.' : 'Compare two USDT offers in Bolivia. Enter prices and fees to see which offer costs less when buying or pays more bolivianos when selling.')
    : page === 'bolivian-blue'
    ? (es ? 'Qué significa dólar paralelo en Bolivia, por qué difiere del tipo de cambio del BCB y cómo comparar ofertas con comisiones.' : 'Learn how Bolivia’s blue dollar differs from the official rate and compare two exchange offers after fees with a worked example.')
    : page === 'home'
    ? (es ? 'Compará el dólar paralelo en Bolivia hoy con el tipo de cambio oficial del BCB. Mirá compra, venta y cuánto recibís por 100 dólares antes de comisiones (USDT/BOB).' : 'How many bolivianos is $100 worth? Compare Bolivia’s blue dollar rate (USDT/BOB) with the official BCB rate and check buy and sell quotes by platform.')
    : (es ? 'Referencia P2P USDT/BOB del dólar blue en Bolivia: consultá compra, venta, hora de lectura y metodología. No es cotización de efectivo.' : 'Bolivia blue dollar P2P USDT/BOB reference: see buy and sell rates, observation time, and methodology. Not a cash quote.');
  let answer = `${quoteDescription} ${es
    ? 'USDT se usa como referencia del USD. Se intentan actualizaciones periódicas y puede haber demoras. Consultá la metodología y el historial; la composición de fuentes de esta lectura no está confirmada aquí.'
    : 'USDT is used as a USD proxy. Updates are attempted periodically and may be delayed. See the methodology and history; the source composition of this reading is not confirmed here.'}`;
  if (page === 'home' || (['cotiza', 'dolar-blue-hoy'].includes(page) && sourceRate)) {
    // Validate the unrounded same-record values, not the two-decimal display pair.
    const sources = sourceObservationModel(sourceRate, now);
    const sameRecord = hasRates && sources.available && Date.parse(sources.observedAt) === Date.parse(observedAt)
      && rateString(sources.buy) === buyStr && rateString(sources.sell) === sellStr;
    const evidence = sameRecord
      ? `${es ? 'Referencias guardadas con esta lectura' : 'Quotes stored with this observation'}: ${sources.platforms.map(p => `${p.name}: ${es ? 'compra' : 'buy'} Bs ${formatObservationRate(p.buy)}, ${es ? 'venta' : 'sell'} Bs ${formatObservationRate(p.sell)}`).join('; ')}. ${es ? 'Mediana por separado para compra y venta; se muestran solo los aportes guardados.' : 'Separate buy and sell medians; only stored contributions are shown.'}`
      : (es ? 'Desglose de fuentes no disponible para este registro; no equivale a cero plataformas consultadas.' : 'Source breakdown unavailable for this record; this does not mean zero platforms were queried.');
    answer = `${quoteDescription} ${es ? 'USDT se usa como referencia del USD. Se intentan actualizaciones periódicas y puede haber demoras.' : 'USDT is used as a USD proxy. Updates are attempted periodically and may be delayed.'} ${evidence} ${es ? 'Consultá la metodología y el historial.' : 'See the methodology and history.'}`;
  }
  if (page === 'home' && observedAt && !stale && Number.isFinite(now) && Date.parse(observedAt) <= now) {
    const firstLine = es
      ? `En Bolivia, comprar 1 USDT cuesta Bs ${buyStr} y venderlo rinde Bs ${sellStr} antes de comisiones.`
      : `In Bolivia, buying 1 USDT costs Bs ${buyStr} and selling it returns Bs ${sellStr} before fees.`;
    answer = answer.replace(quote, firstLine);
  }
  return { title, description, analyticsTitle, answer, observation, observedAt, buyStr, sellStr, hasRates, isStale: stale, language: lang };
}

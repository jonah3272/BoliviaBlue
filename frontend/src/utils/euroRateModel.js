import { validObservationTime } from './observationTime.js';

const validRate = value => typeof value === 'number' && Number.isFinite(value) && value >= 1;

/** EUR can be carried forward independently of USD. Never borrow the USD timestamp. */
export function euroRateModel(rate, now = Date.now()) {
  const observedAt = validObservationTime(rate?.eur_updated_at_iso);
  const available = validRate(rate?.buy_bob_per_eur) && validRate(rate?.sell_bob_per_eur)
    && Boolean(observedAt) && Date.parse(observedAt) <= now + 60000;
  const stale = available && (rate.is_stale === true || rate.eur_derivation === 'usdt-cross-last-valid'
    || now - Date.parse(observedAt) > 20 * 60000);
  return { available, stale, observedAt: available ? observedAt : null,
    buy: available ? rate.buy_bob_per_eur.toFixed(2) : null,
    sell: available ? rate.sell_bob_per_eur.toFixed(2) : null };
}

export function euroExamples(rate, model, language) {
  if (!model.available || model.stale) return [];
  const es = language === 'es';
  const buy = rate.buy_bob_per_eur;
  const sell = rate.sell_bob_per_eur;
  return [
    [es ? '¿Cuántos bolivianos recibiría por 100 euros?' : 'How many bolivianos would I get for 100 euros?',
      es ? `Al vender 100 EUR recibirías unos ${(100 * sell).toFixed(2)} Bs antes de comisiones.` : `Selling 100 EUR would give you about ${(100 * sell).toFixed(2)} BOB before fees.`],
    [es ? '¿Cuánto cuesta comprar 100 euros?' : 'How much would it cost to buy 100 euros?',
      es ? `Comprar 100 EUR costaría unos ${(100 * buy).toFixed(2)} Bs antes de comisiones.` : `Buying 100 EUR would cost about ${(100 * buy).toFixed(2)} BOB before fees.`],
    [es ? '¿Cuántos euros son 1.000 bolivianos?' : 'How much is 1,000 bolivianos in euros?',
      es ? `Con 1.000 Bs obtendrías unos ${(1000 / buy).toFixed(2)} EUR antes de comisiones.` : `1,000 BOB would buy about ${(1000 / buy).toFixed(2)} EUR before fees.`],
  ];
}

// Retain only the dated pair and known public derivation fields. Independent of USD.
export function euroSnapshot(rate, now = Date.now()) {
  const model = euroRateModel(rate, now);
  if (!model.available) return null;
  const known = ['p2p-usdt', 'spot-usdt', 'usdt-cross', 'usdt-cross-last-valid'];
  return {
    buy_bob_per_eur: rate.buy_bob_per_eur,
    sell_bob_per_eur: rate.sell_bob_per_eur,
    eur_updated_at_iso: model.observedAt,
    eur_derivation: known.includes(rate.eur_derivation) ? rate.eur_derivation : null,
    is_stale: Boolean(model.stale),
  };
}

export function euroSeed(now = Date.now()) {
  if (typeof document === 'undefined') return null;
  try {
    return euroSnapshot(JSON.parse(document.getElementById('bb-euro-snapshot')?.textContent), now);
  } catch { return null; }
}

// The initially delivered pair should survive incomplete or older API responses.
// Mark it stale on failure and preserve the actual observation clock.
export function bestEuroQuote(next, previous, failed = false, now = Date.now()) {
  const current = euroSnapshot(next, now);
  const saved = euroSnapshot(previous, now);
  if (current && (!saved || Date.parse(current.eur_updated_at_iso) >= Date.parse(saved.eur_updated_at_iso))) {
    return failed ? { ...current, is_stale: true } : current;
  }
  return saved && { ...saved, is_stale: saved.is_stale || failed || Boolean(current) };
}

export function euroConversion(rate, amount, direction, now = Date.now()) {
  const model = euroRateModel(rate, now);
  if (!model.available || model.stale || !Number.isFinite(amount) || amount <= 0) return null;
  const converted = direction === 'buy' ? amount * rate.buy_bob_per_eur
    : direction === 'sell' ? amount * rate.sell_bob_per_eur
    : direction === 'bob' ? amount / rate.buy_bob_per_eur : NaN;
  return Number.isFinite(converted) && converted >= 0 ? converted : null;
}

export function euroConversionTable(rate, language = 'es', now = Date.now()) {
  const model = euroRateModel(rate, now);
  if (!model.available || model.stale) return null;
  const es = language === 'es';
  const fmt = new Intl.NumberFormat(es ? 'es-BO' : 'en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const amountFormat = new Intl.NumberFormat(es ? 'es-BO' : 'en-US');
  const row = amount => {
    const cost = euroConversion(rate, amount, 'buy', now);
    const proceeds = euroConversion(rate, amount, 'sell', now);
    return [amountFormat.format(amount) + ' EUR', cost === null ? '—' : fmt.format(cost) + ' Bs', proceeds === null ? '—' : fmt.format(proceeds) + ' Bs'];
  };
  return {
    heading: es ? 'Tabla de conversión del euro paralelo a bolivianos' : 'Parallel euro to bolivianos conversion table',
    columns: es ? ['Monto', 'Pagás al comprar', 'Recibís al vender'] : ['Amount', 'Cost to buy', 'Proceeds from selling'],
    note: es ? 'Estimaciones antes de comisiones, con el cruce USDT de la lectura indicada arriba. El precio en efectivo puede ser diferente.' : 'Estimates before fees, using the USDT cross from the reading above. Cash rates may differ.',
    rows: [1, 10, 20, 50, 100, 200, 500, 1000].map(row),
  };
}

export function euroSearchMeta(rate, language = 'es', now = Date.now()) {
  const es = language === 'es';
  const model = euroRateModel(rate, now);
  const heading = es ? 'Euro Blue Bolivia – EUR a BOB (Mercado Paralelo)' : 'Euro Blue Bolivia – EUR to BOB (Parallel Market)';
  const title = model.available
    ? `${es ? (model.stale ? 'Euro Blue Bolivia: Última lectura' : 'Euro Blue Bolivia Hoy') : (model.stale ? 'Euro Blue Bolivia: Last reading' : 'Euro Blue Bolivia Today')}: ${es ? 'Compra' : 'Buy'} ${model.buy} · ${es ? 'Venta' : 'Sell'} ${model.sell}`
    : es ? 'Euro Blue Bolivia | EUR a BOB (Mercado Paralelo)' : 'Euro Blue Bolivia | EUR to BOB (Parallel Market)';
  const quote = model.available
    ? (es ? `Euro blue / paralelo en Bolivia: compra Bs ${model.buy} y venta Bs ${model.sell} por EUR.` : `Euro blue / parallel in Bolivia: buy Bs ${model.buy}, sell Bs ${model.sell} per EUR.`)
    : (es ? 'Referencia EUR/BOB no disponible. No mostramos una cotización de reemplazo.' : 'EUR/BOB reference unavailable. We do not display a replacement quote.');
  const when = model.observedAt ? new Intl.DateTimeFormat(es ? 'es-BO' : 'en-US', {
    timeZone: 'America/La_Paz', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: '2-digit',
  }).format(new Date(model.observedAt)) : null;
  const status = model.stale
    ? (es ? 'Última lectura disponible (desactualizada); no es una cotización actual.' : 'Last available reading (stale); not a current quote.')
    : '';
  const qualification = es ? 'Derivado vía USDT; no es una cotización de efectivo ni el tipo oficial.' : 'Derived via USDT; not a cash quote or the official rate.';
  const description = [quote, status, when ? `${es ? 'Lectura EUR' : 'EUR observation'}: ${when} (Bolivia).` : '', qualification].filter(Boolean).join(' ');
  return { title, heading, quote, when, status, qualification, description };
}

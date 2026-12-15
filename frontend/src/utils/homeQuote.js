import { effectiveBobPerUsd } from '../data/usCardIssuers.js';
import { officialRateModel } from './officialRate.js';
import { formatRate } from './formatters.js';

const positive = n => typeof n === 'number' && Number.isFinite(n) && n > 0;
const fresh = (at, now) => {
  const age = now - Date.parse(at);
  return Number.isFinite(age) && age >= -60000 && age <= 45 * 60000;
};

export function cardBase(row) {
  return [row?.visa_bob_per_usd, row?.mastercard_bob_per_usd, row?.amex_bob_per_usd].find(positive);
}

// The active panel and the quick converter always use the same two numbers.
// Only parallel rates follow the header currency. BCB and card data are USD-only.
export function homeQuote({ mode, currency, rate, card, feeId, language, now = Date.now() }) {
  const es = language === 'es';
  if (mode === 'official') {
    const bcb = officialRateModel(rate, language, now);
    const at = bcb.official_observed_at;
    const available = bcb.available && Date.parse(at) <= now + 60000;
    return {
      mode, currency: 'USD', unit: 'USD', at: available ? at : null, bcb,
      buy: available ? bcb.official_buy : null, sell: available ? bcb.official_sell : null,
      available, stale: bcb.stale,
      heading: es ? 'Banco Central de Bolivia' : 'Central Bank of Bolivia',
      hint: es ? 'Referencia oficial del BCB' : 'Official BCB reference',
    };
  }
  if (mode === 'card') {
    const row = card.row;
    const base = cardBase(row);
    const at = row?.t ?? row?.updated_at_iso;
    const fee = Number(feeId);
    const effective = effectiveBobPerUsd(base, fee / 100);
    const available = positive(effective) && Number.isFinite(Date.parse(at)) && Date.parse(at) <= now + 60000;
    const stale = available && (card.failed || row.is_stale || !fresh(at, now));
    const source = String(row?.source || '').toLowerCase();
    return {
      mode, currency: 'USD', unit: 'USD', available, stale, pending: card.pending,
      base, feeId, at: available ? at : null, wise: source.includes('wise'),
      buy: available ? effective : null, sell: available ? effective : null,
      heading: es ? 'Tarjeta en dólares' : 'USD card estimate',
      hint: es ? `Tarjeta · Comisión FX del ${feeId}% incluida` : `Card · Includes ${feeId}% FX fee`,
    };
  }
  const usd = currency === 'USD';
  const key = currency.toLowerCase();
  const unit = usd ? 'USDT' : currency;
  const buy = rate?.[`buy_bob_per_${key}`] ?? (usd ? rate?.buy : null);
  const sell = rate?.[`sell_bob_per_${key}`] ?? (usd ? rate?.sell : null);
  const at = rate?.[`${key}_updated_at_iso`] ?? rate?.updated_at_iso;
  const available = positive(buy) && positive(sell) && Number.isFinite(Date.parse(at)) && Date.parse(at) <= now + 60000;
  return {
    mode, currency, unit, buy, sell, at, available,
    stale: available && (rate?.is_stale || !fresh(at, now)),
    heading: es ? `Bolivianos por ${unit}` : `Bolivianos per ${unit}`,
    hint: es ? 'Referencia antes de comisiones' : 'Estimate before fees',
  };
}

export function quoteExample(quote) {
  if (!quote.available) return null;
  const amount = quote.buy < 0.1 ? 1000 : 100;
  return { amount, bob: (amount * quote.buy).toFixed(2), value: quote.mode === 'card' ? String(quote.buy) : formatRate(quote.buy, quote.currency) };
}

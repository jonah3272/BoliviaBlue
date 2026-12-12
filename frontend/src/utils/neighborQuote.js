import { validObservationTime } from './observationTime.js';

export function neighborQuote(config, rate, language = 'es', now = Date.now()) {
  const es = language !== 'en';
  const at = validObservationTime(rate?.[config.updatedField]);
  const buy = rate?.[config.buyField];
  const sell = rate?.[config.sellField];
  const available = Boolean(at) && Date.parse(at) <= now + 60000 &&
    [buy, sell].every(n => Number.isFinite(n) && n > 0 && Number.isFinite(n * 1e6));
  const stale = available && (rate.is_stale === true || rate[config.derivationField] === 'usdt-cross-last-valid'
    || now - Date.parse(at) > 20 * 60000);
  const heading = es ? config.h1Es : config.h1En;
  const description = es
    ? `Calculá cuánto cuesta comprar ${config.code} en bolivianos y cuánto recibirías al vender. Referencia vía USDT con hora de Bolivia. No es una oferta de efectivo.`
    : `Compare the cost of buying ${config.code} in bolivianos with the proceeds from selling. USDT cross rate with Bolivia time. Not a cash quote.`;
  const status = !available
    ? (es ? 'Lectura no disponible.' : 'Reading unavailable.')
    : stale ? (es ? 'Última lectura disponible, desactualizada.' : 'Last available reading, now stale.') : '';
  return { available, stale, observedAt: available ? at : null, buy: available ? buy : null,
    sell: available ? sell : null, title: heading + ' | Bolivia Blue', description, heading, status };
}

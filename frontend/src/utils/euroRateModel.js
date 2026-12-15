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

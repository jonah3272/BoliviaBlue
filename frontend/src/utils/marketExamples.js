import { sourceObservationModel } from './sourceObservation.js';

const maxAgeMs = 20 * 60000;

// Both renderers use the same unrounded record and the calculator's trade direction.
export function marketExamples(rate, language, now = Date.now()) {
  return buildExamples(rate, language, now, [50, 100, 500, 1000]);
}

export function usdtExamples(rate, language, now = Date.now()) {
  const examples = buildExamples(rate, language, now, [1, 10, 50, 100, 500, 1000]);
  if (!examples) return null;
  return {
    ...examples,
    expiresAt: Date.parse(examples.iso) + maxAgeMs,
    title: language === 'en' ? 'Buying and selling USDT in bolivianos' : 'Compra y venta de USDT en bolivianos',
  };
}

function buildExamples(rate, language, now, amounts) {
  const source = sourceObservationModel(rate, now);
  const age = now - Date.parse(source.observedAt);
  if (!source.available || source.stale || !(age >= 0 && age <= maxAgeMs)) return null;
  const en = language === 'en';
  const locale = en ? 'en-US' : 'es-BO';
  const number = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const time = new Intl.DateTimeFormat(locale, { timeZone: 'America/La_Paz', dateStyle: 'medium', timeStyle: 'short' });
  return {
    title: en ? 'How many bolivianos for $50, $100 or $500?' : '¿Cuántos bolivianos son 50, 100 o 500 dólares?',
    note: en ? 'USDT is a dollar proxy. These P2P estimates exclude fees. Cash exchange rates can differ.'
      : 'Usamos USDT como referencia del dólar. Los cálculos P2P excluyen comisiones. El cambio en efectivo puede variar.',
    labels: en ? ['USDT', 'You pay to buy (Bs)', 'You get selling (Bs)'] : ['USDT', 'Pagás al comprar (Bs)', 'Recibís al vender (Bs)'],
    stamp: time.format(new Date(source.observedAt)) + ' · Bolivia',
    iso: source.observedAt,
    rows: amounts.map(amount => ({
      amount, buy: number.format(amount * source.buy), sell: number.format(amount * source.sell),
      href: '/calculadora?usd=' + amount + (en ? '&lang=en' : ''),
    })),
  };
}

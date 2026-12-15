import { dollarComparison } from './dollarComparison.js';

export function amountValue(raw) {
  const plain = String(raw).trim().replace(',', '.');
  // One decimal separator only. The full calculator also needs a leading digit.
  return /^(?:\d{1,12}(?:\.\d{0,4})?|\.\d{1,4})$/.test(plain) && Number(plain) > 0
    ? plain.replace(/^\./, '0.').replace(/\.$/, '') : '';
}

export function estimatePurchase(bob, buy) {
  const amount = amountValue(bob);
  if (!amount || !Number.isFinite(buy) || buy <= 0) return null;
  const result = Number(amount) / buy;
  return result >= 0.00005 ? result.toFixed(4) : null;
}

export function homeExchange(rate, language, now = Date.now()) {
  const es = language !== 'en';
  const m = dollarComparison(rate, language, true, now);
  const gap = m?.gapPercent;
  return {
    ...m, gap, gapTitle: es ? 'Brecha P2P' : 'P2P gap',
    title: es ? 'Conversor rápido' : 'Quick converter',
    swap: es ? 'Invertir monedas' : 'Swap currencies',
    input: es ? 'Entregás' : 'You give',
    output: es ? 'Recibís' : 'You receive',
    more: es ? 'Calculadora completa' : 'Full calculator',
    euro: es ? 'Dólares y euros' : 'Dollars and euros',
    noPrice: es ? 'Sin cotización actual' : 'No current quote',
    tooSmall: es ? 'Monto muy pequeño' : 'Amount too small',
    missing: es ? 'Ingresá un monto' : 'Enter an amount',
    hint: es ? 'Estimación P2P antes de comisiones' : 'P2P estimate before fees',
    unit: es ? 'Bolivianos por USDT' : 'Bolivianos per USDT',
    sell: es ? 'Venta' : 'Sell',
    buy: es ? 'Compra' : 'Buy',
    main: es ? '/calculadora' : '/calculadora?lang=en',
  };
}

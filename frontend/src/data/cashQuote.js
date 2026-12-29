import { travelGuidePath } from '../config/travelGuide.js';

export function cashLink(language) {
  return {
    href: travelGuidePath(language) + '#cash-quote',
    label: language === 'en' ? 'Ask for a cash quote in Spanish' : 'Compará dos ofertas de cambio en efectivo',
  };
}

export function cashCopy(language) {
  return language === 'en' ? {
    title: 'How many bolivianos will I get for my dollars?',
    intro: 'Show this question at the exchange counter. Ask each place about the same bills. Divide the bolivianos you would receive after fees by the dollars you hand over to get the cash rate.',
    translation: 'How many bolivianos will I receive after all fees? Can I get a receipt?',
  } : {
    title: '¿Cuántos bolivianos recibo por mis dólares?',
    intro: 'Mostrá esta pregunta en la casa de cambio. Consultá por los mismos billetes en ambos lugares. Para calcular el tipo de cambio efectivo, dividí los bolivianos que recibís después de comisiones entre los dólares que entregás.',
  };
}

// Accept either decimal separator, never guess what a thousands separator means.
export function cents(input) {
  const match = /^(\d{1,7})(?:[.,](\d{1,2}))?$/.exec(String(input).trim());
  return match ? Number(match[1] + (match[2] || '').padEnd(2, '0')) || null : null;
}

export function spanishQuestion(usd) {
  const amount = (usd / 100).toFixed(2).replace(/\.00$/, '').replace('.', ',');
  return 'Si le entrego USD ' + amount + ', ¿cuántos bolivianos recibo después de todas las comisiones? ¿Me da un recibo?';
}

export function compareCash(amount, first, second) {
  const usd = cents(amount);
  const a = cents(first);
  const b = cents(second);
  if (!usd) return null;
  return {
    question: spanishQuestion(usd),
    rates: [a, b].map(net => net ? net / usd : null),
    difference: a && b ? a - b : null,
  };
}

// Avoid Number(null) and Number('') silently producing a zero quote.
export function estimateSale(amount, rate) {
  const positive = n => (typeof n === 'string' || typeof n === 'number') && Number.isFinite(Number(n)) && Number(n) > 0;
  if (!positive(amount) || !positive(rate)) return null;
  const result = Number(amount) * Number(rate);
  return Number.isFinite(result) && result >= 0.005 ? result.toFixed(2) : null;
}

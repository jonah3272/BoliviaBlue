// Same USDT quantity for both offers. Integers keep totals exact through
// four price decimals, two amount decimals and final rounding to centavos.
function units(input, decimals, maxDigits) {
  const parts = String(input).trim().replace(',', '.').split('.');
  const [whole, fraction = ''] = parts;
  if (parts.length > 2 || !/^\d+$/.test(whole) || whole.length > maxDigits ||
      !/^\d*$/.test(fraction) || fraction.length > decimals) return NaN;
  return Number(whole + fraction.padEnd(decimals, '0'));
}
export function compareOffers(quantity, offers, side) {
  const amount = units(quantity, 2, 7);
  if (!(amount > 0) || offers.length !== 2 || !['buy', 'sell'].includes(side)) return null;
  const totals = offers.map(({price, fee}) => {
    const rate = units(price, 4, 3);
    const charge = units(fee, 2, 7);
    if (!(rate > 0) || !Number.isFinite(charge)) return NaN;
    const gross = Math.round(amount * rate / 10000);
    return gross > 0 ? gross + (side === 'buy' ? charge : -charge) : NaN;
  });
  if (!totals.every(n => n > 0)) return null;
  const difference = totals[0] - totals[1];
  return { totals, winner: !difference ? null : (side === 'buy' ? difference < 0 : difference > 0) ? 'A' : 'B',
    savings: Math.abs(difference) };
}

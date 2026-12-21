// Fee is in BOB. Buying uses a fixed BOB budget, selling a fixed USDT amount.
export function quoteCheck(amount, buying, reference, offer, fee = '') {
  const decimal = (raw, places) => {
    const value = String(raw).trim().replace(',', '.');
    if (!/^(?:\d{1,9}(?:\.\d*)?|\.\d+)$/.test(value) ||
        (value.split('.')[1]?.length || 0) > places) return NaN;
    return Number(value);
  };
  const size = decimal(amount, 4);
  const rate = decimal(offer, 6);
  const cost = fee === '' ? 0 : decimal(fee, 2);
  if (!(size > 0 && rate > 0 && cost >= 0 && Number.isFinite(reference) && reference > 0)) return null;
  const net = buying ? (size - cost) / rate : size * rate - cost;
  const base = buying ? size / reference : size * reference;
  const scale = buying ? 10000 : 100;
  const rounded = value => Math.round((value + Number.EPSILON * value) * scale);
  if (![net, base].every(value => rounded(value) > 0 && Number.isSafeInteger(rounded(value)))) return null;
  const format = n => (n / scale).toFixed(buying ? 4 : 2);
  const delta = rounded(net) - rounded(base);
  return { net: format(rounded(net)), base: format(rounded(base)), delta, difference: format(Math.abs(delta)), unit: buying ? 'USDT' : 'Bs' };
}

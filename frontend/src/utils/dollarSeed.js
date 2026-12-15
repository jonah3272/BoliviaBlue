import durable from '../../../shared/dollarSnapshot.cjs';

// The same seed is used by the hero, the dedicated dollar pages and USD cards.
export function dollarSeed() {
  if (typeof document === 'undefined') return null;
  const row = durable.readSnapshot(document.getElementById('bb-dollar-snapshot')?.textContent);
  if (!row) return null;
  const buy = row.buy_bob_per_usd, sell = row.sell_bob_per_usd;
  const mid = (buy + sell) / 2;
  return {
    ...row, buy, sell, mid, mid_bob_per_usd: mid, updatedAt: row.updated_at_iso,
    officialBuy: row.official_buy, officialSell: row.official_sell, officialMid: row.official_mid,
    quoteKind: row.quote_kind, currency: 'USD',
  };
}

export function checkedUpdate(data, previous) {
  const verified = durable.snapshot(previous);
  if (!verified) return data;
  const next = durable.snapshot(data);
  if (!next || Date.parse(next.updated_at_iso) < Date.parse(verified.updated_at_iso)) {
    throw new Error('No newer verified observation');
  }
  return { ...data, ...durable.bestSnapshot([next, verified]) };
}

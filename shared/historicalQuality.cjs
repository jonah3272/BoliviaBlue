// Manually reviewed exclusions, 2026-12-15. Public stored readings on Dec 12–14
// depart sharply from the immediately preceding and following ~12 BOB quotes.
// Match the timestamp AND original pair so a corrected observation is retained.
// Keep the original database rows for investigation; never interpolate replacements.
const P2P_EXCLUSIONS = [
  // Dec 17 evidence, previous day: no source observation, adjacent quotes near 11.9.
  ['2026-12-16T07:00:00Z', 1.01, 1.02],
  ['2026-12-12T09:18:28.831131Z', 9.4321, 9.5],
  ['2026-12-12T15:31:01Z', 9.88, 9.8],
  ['2026-12-14T04:57:44Z', 77.77, 78.88],
  ['2026-12-14T10:00:00Z', 1, 1],
  ['2026-12-14T12:38:33.620Z', 1.23, 1.24],
  ['2026-12-14T22:56:30Z', 2, 1.99],
];
const BCB_EXCLUSIONS = [
  ['2026-12-12T20:42:18Z', 1, 1],
  ['2026-12-14T03:07:19Z', 1, 1],
  ['2026-12-14T23:23:09Z', 1, 1],
];
function index(entries) {
  return new Map(entries.map(([t, buy, sell]) => [Date.parse(t), [buy, sell]]));
}
const p2p = index(P2P_EXCLUSIONS), bcb = index(BCB_EXCLUSIONS);
const positive = n => Number.isFinite(n) && n > 0;
// Numeric columns can be stored as REAL in older schemas.
const close = (a, b) => positive(a) && Math.abs(a - b) <= (2 ** -23) * Math.max(1, Math.abs(b));
function matches(row, entries, buyKey, sellKey) {
  const pair = entries.get(Date.parse(row?.t));
  return Boolean(pair && close(row[buyKey], pair[0]) && close(row[sellKey], pair[1]));
}
function excludedP2P(row) {
  return matches(row, p2p, 'buy', 'sell');
}
function excludedOfficial(row) {
  return matches(row, bcb, 'official_buy', 'official_sell');
}
function maskExcludedOfficial(row) {
  if (!excludedOfficial(row)) return row;
  // A rejected BCB reading must leave a gap; the independent P2P pair survives.
  return { ...row, official_buy: null, official_sell: null, official_mid: null, official_observation: null };
}
module.exports = { P2P_EXCLUSIONS, BCB_EXCLUSIONS, excludedP2P, excludedOfficial, maskExcludedOfficial };

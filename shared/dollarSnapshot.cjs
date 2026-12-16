const { excludedP2P, maskExcludedOfficial } = require('./historicalQuality.cjs');
const { sourcePayload } = require('./rateProvenance.cjs');
const { officialPayload } = require('./officialProvenance.cjs');

const routes = ['/', '/dolar-blue-hoy', '/cotiza-dolar-paralelo'];

// Accept only the public fields proven by the stored, same-record platform quotes.
// A cache hit, build or browser refresh must never advance the observation clock.
function snapshot(row, now = Date.now()) {
  if (!row) return null;
  const t = row.updated_at_iso ?? row.updatedAt ?? row.t;
  const buy = row.buy_bob_per_usd ?? row.buy;
  const sell = row.sell_bob_per_usd ?? row.sell;
  if (typeof t !== 'string' || typeof buy !== 'number' || typeof sell !== 'number') return null;
  const age = now - Date.parse(t);
  if (!Number.isFinite(age) || age < 0 || !(buy >= 1 && sell >= 1)) return null;
  if (excludedP2P({ t, buy, sell })) return null;
  const evidence = sourcePayload({ t, buy, sell, source_observation: row.source_observation });
  if (!evidence.source_count) return null;
  const official = officialPayload(maskExcludedOfficial({ ...row, t }), { now });
  if (Date.parse(official.official_observed_at) > now) Object.assign(official, officialPayload(null, { now }));
  return {
    ...evidence, ...official, updated_at_iso: t, buy_bob_per_usd: buy, sell_bob_per_usd: sell,
    is_stale: Boolean(row.is_stale || row.isStale || age > 45 * 60000),
  };
}

function hasBoard(data) {
  return data?.official_mid != null && data.official_mid === data.official_buy && data.official_buy === data.official_sell;
}

// The BCB publishes on its own clock. If missing, carry only a separately dated,
// explicitly stale official observation, never a source from another P2P row.
function bestSnapshot(candidates, now = Date.now()) {
  const data = candidates.map(row => snapshot(row, now)).filter(Boolean)
    .sort((a, b) => Date.parse(b.updated_at_iso) - Date.parse(a.updated_at_iso));
  const latest = data[0];
  if (!latest) return null;
  if (!hasBoard(latest)) {
    const bcb = data.filter(hasBoard).sort((a,b) => Date.parse(b.official_observed_at) - Date.parse(a.official_observed_at))[0];
    if (bcb) Object.assign(latest, officialPayload({ ...bcb, official_observation: { ...bcb.official_observation, status: 'stale' } }, { now }));
  }
  return latest;
}

function readSnapshot(json, now = Date.now()) {
  try { return snapshot(JSON.parse(json), now); } catch { return null; }
}

module.exports = { snapshot, readSnapshot, hasBoard, bestSnapshot, routes };

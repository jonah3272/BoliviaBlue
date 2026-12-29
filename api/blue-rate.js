const { officialPayload } = require('../shared/officialProvenance.cjs');
const { sourcePayload, publicRateCacheUntil } = require('../shared/rateProvenance.cjs');
const {
  STALE_MS,
  createSupabaseClient,
  refreshBlueFromBinance,
  isRateStale,
} = require('./_lib/binanceRefresh');
const { attachOfficial } = require('./_lib/officialRate');
const { attachFreshCardRate, toPayload: toCardPayload } = require('./_lib/cardRate');

// Derivation belongs to the specific observation, never to the warm instance.
let cachedRate;
let inFlightRate;
let publicClient;
function getPublicClient() {
  return publicClient ||= createSupabaseClient();
}
const LAST_VALID_PAIRS = [
  {
    buy: 'buy_bob_per_eur',
    sell: 'sell_bob_per_eur',
    iso: 'eur_updated_at_iso',
  },
  {
    buy: 'buy_bob_per_cop',
    sell: 'sell_bob_per_cop',
    iso: 'cop_updated_at_iso',
  },
  {
    buy: 'buy_bob_per_pen',
    sell: 'sell_bob_per_pen',
    iso: 'pen_updated_at_iso',
  },
  {
    buy: 'buy_bob_per_ars',
    sell: 'sell_bob_per_ars',
    iso: 'ars_updated_at_iso',
  },
  {
    buy: 'buy_bob_per_clp',
    sell: 'sell_bob_per_clp',
    iso: 'clp_updated_at_iso',
  },
];

async function attachLastValidPair(supabase, data, spec) {
  if (data[spec.buy] != null && data[spec.sell] != null) return null;
  try {
    const { data: last } = await supabase
      .from('rates')
      .select(`${spec.buy}, ${spec.sell}, t`)
      .not(spec.buy, 'is', null)
      .not(spec.sell, 'is', null)
      .order('t', { ascending: false })
      .limit(1)
      .maybeSingle();
    if (last?.[spec.buy] != null && last?.[spec.sell] != null) {
      return {
        [spec.buy]: last[spec.buy],
        [spec.sell]: last[spec.sell],
        [spec.iso]: last.t,
        [spec.iso.replace('_updated_at_iso', '_derivation')]: 'usdt-cross-last-valid',
      };
    }
  } catch {
    /* keep USD row even if this fiat lookup fails */
  }
  return null;
}

function toPayload(data, extras = {}) {
  const generatedAt = extras.generated_at_iso || new Date().toISOString();
  const hasEur = data.buy_bob_per_eur != null && data.sell_bob_per_eur != null;
  const hasCop = data.buy_bob_per_cop != null && data.sell_bob_per_cop != null;
  const hasPen = data.buy_bob_per_pen != null && data.sell_bob_per_pen != null;
  const hasArs = data.buy_bob_per_ars != null && data.sell_bob_per_ars != null;
  const hasClp = data.buy_bob_per_clp != null && data.sell_bob_per_clp != null;
  const eurDerivation =
    extras.eur_derivation ||
    data.eur_derivation ||
    (hasEur ? 'usdt-cross' : null);
  const copDerivation =
    extras.cop_derivation ||
    data.cop_derivation ||
    (hasCop ? 'p2p-usdt' : null);
  const penDerivation =
    extras.pen_derivation ||
    data.pen_derivation ||
    (hasPen ? 'p2p-usdt' : null);
  const arsDerivation =
    extras.ars_derivation ||
    data.ars_derivation ||
    (hasArs ? 'p2p-usdt' : null);
  const clpDerivation =
    extras.clp_derivation ||
    data.clp_derivation ||
    (hasClp ? 'p2p-usdt' : null);
  return {
    ...sourcePayload(data),
    buy_bob_per_usd: data.buy,
    sell_bob_per_usd: data.sell,
    ...officialPayload(data),
    buy_bob_per_brl: data.buy_bob_per_brl,
    sell_bob_per_brl: data.sell_bob_per_brl,
    buy_bob_per_eur: data.buy_bob_per_eur,
    sell_bob_per_eur: data.sell_bob_per_eur,
    buy_bob_per_cop: data.buy_bob_per_cop,
    sell_bob_per_cop: data.sell_bob_per_cop,
    buy_bob_per_pen: data.buy_bob_per_pen,
    sell_bob_per_pen: data.sell_bob_per_pen,
    buy_bob_per_ars: data.buy_bob_per_ars,
    sell_bob_per_ars: data.sell_bob_per_ars,
    buy_bob_per_clp: data.buy_bob_per_clp,
    sell_bob_per_clp: data.sell_bob_per_clp,
    updated_at_iso: data.t,
    generated_at_iso: generatedAt,
    eur_updated_at_iso: data.eur_updated_at_iso || (hasEur ? data.t : null),
    cop_updated_at_iso: data.cop_updated_at_iso || (hasCop ? data.t : null),
    pen_updated_at_iso: data.pen_updated_at_iso || (hasPen ? data.t : null),
    ars_updated_at_iso: data.ars_updated_at_iso || (hasArs ? data.t : null),
    clp_updated_at_iso: data.clp_updated_at_iso || (hasClp ? data.t : null),
    is_stale: isRateStale(data.t, STALE_MS),
    eur_derivation: eurDerivation,
    cop_derivation: copDerivation,
    pen_derivation: penDerivation,
    ars_derivation: arsDerivation,
    clp_derivation: clpDerivation,
    sample_buy: [],
    sample_sell: [],
  };
}

/**
 * GET /api/blue-rate
 * Returns latest parallel rate. If the stored row is stale (>20m), refreshes
 * from Binance P2P first so traffic heals GHA cron drift without a secret.
 */
module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    const view = String(req.query?.view || '').toLowerCase();
    if (view !== 'card' && cachedRate?.until > Date.now()) {
      return sendRate(res, cachedRate.payload);
    }
    if (view === 'card') {
      const row = await attachFreshCardRate(getPublicClient());
      if (!row) {
        return res.status(503).json({ error: 'No card rate data available yet' });
      }
      const card = toCardPayload(row);
      const now = Date.now();
      const observed = Date.parse(card.updated_at_iso);
      if (observed > now) card.is_stale = true;
      const seconds = Math.min(60, Math.floor((observed + STALE_MS - now) / 1000));
      if (!card.is_stale && observed <= now && seconds > 0) {
        res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=' + seconds + ', must-revalidate');
      }
      return res.status(200).json(card);
    }

    // Concurrent cold misses in one Node instance share the same read/repair.
    // Failures and incomplete observations are not retained as cache hits.
    if (!inFlightRate) {
      inFlightRate = loadRate().finally(() => { inFlightRate = undefined; });
    }
    const result = await inFlightRate;
    if (result.status !== 200) return res.status(result.status).json(result.payload);
    return sendRate(res, result.payload);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error', message: err.message });
  }
};

async function loadRate() {
  const supabase = getPublicClient();
  let { data, error } = await supabase
    .from('rates')
    .select('*')
    .order('t', { ascending: false })
    .limit(1)
    .single();

  if (error || !data) {
    return { status: 503, payload: {
      error: 'No rate data available yet',
      message: error?.message || 'Empty rates table',
    } };
  }

  if (isRateStale(data.t, STALE_MS)) {
    try {
      // Re-check age in case another instance just wrote.
      const { data: latest } = await supabase
        .from('rates')
        .select('t')
        .order('t', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (isRateStale(latest?.t, STALE_MS)) {
        const refreshed = await refreshBlueFromBinance(supabase, { refreshCard: false });
        const { row } = refreshed;
        data = { ...row };
        for (const code of ['eur', 'cop', 'pen', 'ars', 'clp']) {
          data[code + '_derivation'] = refreshed[code + 'Derivation'];
        }
      } else {
        const { data: fresh } = await supabase
          .from('rates')
          .select('*')
          .order('t', { ascending: false })
          .limit(1)
          .single();
        if (fresh) data = fresh;
      }
    } catch (healErr) {
      console.error('[blue-rate] self-heal failed:', healErr.message || healErr);
      // Fall through with stale row rather than 500ing the public API.
    }
  }

  // Only look up missing pairs. Card data has its own endpoint and refresh job.
  const pairs = await Promise.all(LAST_VALID_PAIRS.map(spec => attachLastValidPair(supabase, data, spec)));
  data = Object.assign({}, data, ...pairs);
  data = await attachOfficial(data, supabase);
  const payload = toPayload(data);
  const until = publicRateCacheUntil(payload, Date.now());
  if (until && (!cachedRate || Date.parse(payload.updated_at_iso) >= Date.parse(cachedRate.payload.updated_at_iso))) {
    cachedRate = { payload, until };
  }
  return { status: 200, payload };
}

function sendRate(res, payload) {
  const now = Date.now();
  // A request completing on the freshness boundary must not renew stale data.
  const until = publicRateCacheUntil(payload, now);
  const current = until ? payload : { ...payload, ...officialPayload(payload, { now }),
    is_stale: payload.is_stale || Date.parse(payload.updated_at_iso) > now || isRateStale(payload.updated_at_iso, STALE_MS) };
  // Never extend an expired cache by reclassifying an observation at send time.
  const seconds = Math.floor((until - now) / 1000);
  if (seconds > 0) {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=' + seconds + ', must-revalidate');
  }
  return res.status(200).json(current);
}

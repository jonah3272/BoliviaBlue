const { officialPayload } = require('../shared/officialProvenance.cjs');
const { sourcePayload } = require('../shared/rateProvenance.cjs');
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
    const supabase = createSupabaseClient();
    if (view === 'card') {
      const row = await attachFreshCardRate(supabase);
      if (!row) {
        return res.status(503).json({ error: 'No card rate data available yet' });
      }
      const card = toCardPayload(row);
      if (!card.is_stale) res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, must-revalidate');
      return res.status(200).json(card);
    }

    let { data, error } = await supabase
      .from('rates')
      .select('*')
      .order('t', { ascending: false })
      .limit(1)
      .single();

    if (error || !data) {
      return res.status(503).json({
        error: 'No rate data available yet',
        message: error?.message || 'Empty rates table',
      });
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
          const refreshed = await refreshBlueFromBinance(supabase);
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
    const now = Date.now();
    const observed = Date.parse(data.t);
    // Keep only complete, fresh public responses. Never cache a partial EUR outage.
    if (observed <= now && observed > now - STALE_MS && !payload.is_stale
        && payload.buy_bob_per_usd > 0 && payload.sell_bob_per_usd > 0
        && payload.buy_bob_per_eur >= 1 && payload.sell_bob_per_eur >= 1
        && payload.eur_derivation !== 'usdt-cross-last-valid'
        && Date.parse(payload.eur_updated_at_iso) === observed
        && payload.official_mid > 0 && payload.source_count > 0
        && (!cachedRate || observed >= Date.parse(cachedRate.payload.updated_at_iso))) {
      cachedRate = { payload, until: Math.min(now + 20000, observed + STALE_MS) };
    }
    return sendRate(res, payload);
  } catch (err) {
    return res.status(500).json({ error: 'Internal server error', message: err.message });
  }
};

function sendRate(res, payload) {
  const seconds = Math.min(60, Math.floor((Date.parse(payload.updated_at_iso) + STALE_MS - Date.now()) / 1000));
  if (!payload.is_stale && seconds > 0 && payload.buy_bob_per_usd > 0 && payload.sell_bob_per_usd > 0
      && payload.buy_bob_per_eur >= 1 && payload.sell_bob_per_eur >= 1
      && payload.eur_derivation !== 'usdt-cross-last-valid') {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=' + seconds + ', must-revalidate');
  }
  return res.status(200).json(payload);
}

const { createClient } = require('@supabase/supabase-js');

const { exportOptions, fetchHistoricalExport, toCsv } = require('./_lib/historicalExport');

function client() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) throw new Error('Missing Supabase env on Vercel');
  return createClient(url, key);
}

module.exports = async function handler(req, res) {
  // Share this existing function so evidence reports stay within the free function cap.
  if (req.query.feature === 'daily-evidence') return require('./_lib/dailyReport')(req, res);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept, Origin');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  try {
    // Read only. This fallback does not depend on live collectors, card prices,
    // currency crosses or an in-memory cache surviving a function cold start.
    if (req.query.feature === 'euro-snapshot') {
      res.setHeader('Cache-Control', 'no-store');
      const { data, error } = await client().from('rates')
        .select('t,buy_bob_per_eur,sell_bob_per_eur')
        .gte('buy_bob_per_eur', 1).gte('sell_bob_per_eur', 1)
        .lte('t', new Date().toISOString()).order('t', { ascending: false }).limit(8);
      const saved = !error && data?.find(row => Number.isFinite(row.buy_bob_per_eur)
        && Number.isFinite(row.sell_bob_per_eur) && row.buy_bob_per_eur >= 1
        && row.sell_bob_per_eur >= 1 && Date.parse(row.t) <= Date.now());
      if (!saved) return res.status(503).json({ error: 'No dated EUR observation available' });
      return res.status(200).json({
        buy_bob_per_eur: saved.buy_bob_per_eur, sell_bob_per_eur: saved.sell_bob_per_eur,
        eur_updated_at_iso: saved.t, eur_derivation: 'usdt-cross-last-valid', is_stale: true,
      });
    }
    if (req.query.feature === 'dollar-snapshot') {
      const { bestSnapshot } = require('../shared/dollarSnapshot.cjs');
      const { data, error } = await client().from('rates')
        .select('t,buy,sell,source_observation,official_buy,official_sell,official_mid,official_observation')
        .order('t', { ascending: false }).limit(32);
      const saved = !error && bestSnapshot(data || []);
      if (!saved) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(503).json({ error: 'No verified snapshot available' });
      }
      res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, must-revalidate');
      return res.status(200).json({ ...saved, is_stale: true });
    }
    const options = exportOptions(req.query);
    const result = await fetchHistoricalExport(client(), options);
    const { metadata } = result;
    const coverageHeaders = {
      'X-Data-Range': result.range,
      'X-Data-Rows': String(result.count),
      'X-Data-Limit': String(metadata.limit),
      'X-Data-Truncated': String(metadata.truncated),
      'X-Data-Start': metadata.returned_start || '',
      'X-Data-End': metadata.returned_end || '',
      'X-Data-Provenance': metadata.source_provenance,
      'X-Data-Reviewed-P2P-Skipped': String(metadata.reviewed_p2p_rows_skipped_during_scan),
      'X-Data-Reviewed-BCB-Masked': String(metadata.reviewed_bcb_rows_masked),
      'X-Official-Provenance': 'legacy-values-unverified; per-row-status-in-json',
    };
    for (const [key, value] of Object.entries(coverageHeaders)) res.setHeader(key, value);
    res.setHeader('Access-Control-Expose-Headers', Object.keys(coverageHeaders).join(', '));
    const wantJson = req.query.format === 'json' || (req.url && req.url.includes('.json'));

    if (result.count > 0) {
      res.setHeader('Cache-Control', 'public, max-age=60, s-maxage=900, must-revalidate');
    }
    if (wantJson) {
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      return res.status(200).json(result);
    }

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    return res.status(200).send(toCsv(result.points));
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    return res.status(err.statusCode || 500).json({ error: err.statusCode === 400 ? 'Invalid export request' : 'Internal server error', message: err.message });
  }
};

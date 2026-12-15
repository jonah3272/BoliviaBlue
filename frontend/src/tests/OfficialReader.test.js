import { beforeEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ row: null, points: [], selections: [] }));
vi.mock('../utils/supabase', () => ({ supabase: { from: () => {
  let selection;
  const query = new Proxy({}, { get(_, key) {
    if (key === 'select') return value => { selection = value; mocks.selections.push(value); return query; };
    if (key === 'single') return async () => ({ data: mocks.row });
    if (key === 'maybeSingle') return async () => ({ data: null });
    if (key === 'then') return resolve => resolve({ data: selection?.startsWith('t,') ? mocks.points : null });
    return () => query;
  } });
  return query;
} } }));
vi.mock('../utils/logger', () => ({ default: { log: vi.fn(), warn: vi.fn(), error: vi.fn() } }));
const observedAt = new Date().toISOString();
const boardDate = new Date(Date.now() - 4 * 3600000).toISOString().slice(0, 10);
const values = { official_buy: 11.68, official_sell: 11.68, official_mid: 11.68 };
const observation = { version: 1, status: 'verified', source: 'bcb', source_url: 'https://www.bcb.gob.bo/', source_date: boardDate, observed_at: observedAt, buy: 11.68, sell: 11.68, mid: 11.68 };
const p2p = { t: observedAt, buy: 12.02, sell: 11.98, mid: 12, buy_bob_per_cop: .002, sell_bob_per_cop: .003, mid_bob_per_cop: .0025 };
beforeEach(() => { vi.resetModules(); mocks.selections = []; mocks.points = []; vi.unstubAllGlobals(); });

for (const status of ['verified', 'stale']) it(`direct Supabase ${status} metadata survives the current reader and USD history`, async () => {
  mocks.row = { ...p2p, ...values, official_observation: { ...observation, status } };
  mocks.points = [mocks.row];
  const { fetchBlueRate, fetchBlueHistory } = await import('../utils/api');
  const result = await fetchBlueRate();
  expect(result).toMatchObject({ ...values, official_status: status, official_source: 'bcb', official_source_date: boardDate, official_observed_at: observedAt });
  expect(result.official_observation).toEqual(mocks.row.official_observation);
  const { points } = await fetchBlueHistory('1D');
  expect(points[0].official_observation).toEqual(mocks.row.official_observation);
  expect(mocks.selections).toContain('t, buy, sell, mid, official_buy, official_sell, official_mid, official_observation');
});

for (const [label, fields, status] of [['missing', {}, 'unavailable'], ['legacy', values, 'unverified'], ['null', { official_buy: null, official_sell: null, official_mid: null }, 'unavailable']]) it(`${label} values remain unavailable without looking for arbitrary last-official rows`, async () => {
  mocks.row = { ...p2p, ...fields }; mocks.points = [mocks.row];
  const { fetchBlueRate, fetchBlueHistory } = await import('../utils/api');
  const result = await fetchBlueRate();
  expect(result).toMatchObject({ buy: 12.02, sell: 11.98, official_buy: null, official_sell: null, official_mid: null, official_status: status, official_source: null });
  expect(mocks.selections).not.toContain('official_buy, official_sell, official_mid');
  const { points } = await fetchBlueHistory('1D');
  expect(points[0]).toMatchObject({ official_buy: null, official_status: status });
});

for (const fields of [{ official_buy: null, official_sell: null, official_mid: null }, {}]) it('self-heal discards older official values when a new response is unavailable or omits them', async () => {
  mocks.row = { ...p2p, t: new Date(Date.now() - 3600000).toISOString(), ...values, official_observation: observation };
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ buy_bob_per_usd: 12.02, sell_bob_per_usd: 11.98, updated_at_iso: observedAt, ...fields }) }));
  const { fetchBlueRate } = await import('../utils/api');
  expect(await fetchBlueRate()).toMatchObject({ official_buy: null, official_sell: null, official_mid: null, official_status: 'unavailable', official_source: null });
});

it('non-USD readers preserve actual BCB USD values, never fabricate official fiat crosses', async () => {
  mocks.row = { ...p2p, ...values, official_observation: observation };
  const { fetchBlueRate } = await import('../utils/api');
  const result = await fetchBlueRate('COP');
  expect(result).toMatchObject({ buy: .002, sell: .003, ...values, official_observation: observation });
});

it('removes reviewed spikes before chart thinning and keeps an independent P2P quote with a rejected BCB rate', async () => {
  const quality = (await import('../../../shared/historicalQuality.cjs')).default;
  const genuine = { t: '2026-12-14T04:57:40Z', buy: 11.98, sell: 11.91, mid: 11.945, buy_bob_per_eur: 12.7, sell_bob_per_eur: 12.5 };
  const later = { ...genuine, t: '2026-12-14T23:26:00Z' };
  const wrong = quality.P2P_EXCLUSIONS.map(([t, buy, sell]) => ({ t, buy, sell, mid: (buy + sell) / 2, buy_bob_per_eur: 80, sell_bob_per_eur: 81 }));
  const officialTime = '2026-12-14T03:07:19Z';
  const official = { ...genuine, t: officialTime, official_buy: 1, official_sell: 1, official_mid: 1, official_observation: { ...observation, status: 'stale', source_date: '2026-12-14', observed_at: officialTime, buy: 1, sell: 1, mid: 1 } };
  mocks.points = [official, ...wrong, genuine, later].sort((a, b) => Date.parse(a.t) - Date.parse(b.t));
  const { fetchBlueHistory } = await import('../utils/api');
  for (const range of ['1D', '1W', '1M', '1Y', 'ALL']) {
    for (const currency of ['USD', 'EUR']) {
      const { points } = await fetchBlueHistory(range, currency);
      expect(points.length).toBeGreaterThan(1);
      expect(points.every(p => p.buy >= 11.98 && p.buy <= 12.7)).toBe(true);
      expect(points.some(p => p.t === officialTime)).toBe(true);
      if (currency === 'USD') expect(points.find(p => p.t === officialTime).official_buy).toBe(null);
    }
  }
});

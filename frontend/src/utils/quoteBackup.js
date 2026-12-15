import durable from '../../../shared/dollarSnapshot.cjs';

// Supabase and the site API read the same observations. Avoid a second request
// on a fast connection, but don't make a visitor wait for every database retry.
const pending = new Map();
async function siteQuote(path) {
  if (!pending.has(path)) {
    const task = fetch(path, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) })
      .then(response => {
        if (!response.ok) throw new Error('Quote service unavailable');
        return response.json();
      })
      .finally(() => pending.delete(path));
    pending.set(path, task);
  }
  return pending.get(path);
}

export async function withQuoteBackup(read, backup, delay = 1200) {
  let launch, timer, deadline;
  const start = new Promise(resolve => {
    launch = resolve;
    timer = setTimeout(resolve, delay);
  });
  const primary = read().catch(error => {
    launch();
    throw error;
  });
  try {
    return await Promise.race([
      Promise.any([primary, start.then(backup)]),
      new Promise((_, reject) => { deadline = setTimeout(() => reject(new Error('Quote timed out')), 18000); }),
    ]);
  } finally {
    clearTimeout(timer);
    clearTimeout(deadline);
  }
}

export async function siteDollarQuote() {
  const data = await siteQuote('/api/blue-rate');
  const verified = durable.snapshot(data);
  if (!verified || verified.is_stale) throw new Error('Missing fresh platform observations');
  const buy = verified.buy_bob_per_usd, sell = verified.sell_bob_per_usd;
  const mid = (buy + sell) / 2;
  return { ...data, ...verified, buy, sell, mid, mid_bob_per_usd: mid };
}

export const siteCardQuote = () => siteQuote('/api/card-rate');

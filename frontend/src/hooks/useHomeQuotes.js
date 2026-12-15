import { useCallback, useEffect, useState } from 'react';
import { useCurrency } from '../contexts/CurrencyContext';
import { fetchCardRates } from '../utils/api';
import { trackOfficialRateToggle, trackRateCardView, trackRateUpdate } from '../utils/analytics';
import { homeQuote, cardBase } from '../utils/homeQuote';
import useCardFee from './useCardFee';

async function loadCardQuote() {
  const row = await fetchCardRates().catch(() => null);
  if (cardBase(row) && Number.isFinite(Date.parse(row.t))) return row;
  // The first-party endpoint is also available when the browser cannot reach Supabase.
  const response = await fetch('/api/card-rate', { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000) });
  if (!response.ok) throw new Error('Card quote unavailable');
  const latest = await response.json();
  if (!cardBase(latest) || !Number.isFinite(Date.parse(latest.t ?? latest.updated_at_iso))) throw new Error('Invalid card quote');
  return { ...latest, t: latest.t ?? latest.updated_at_iso };
}

export default function useHomeQuotes(rate, language) {
  const { currency } = useCurrency();
  const [mode, setMode] = useState('blue');
  const [feeId, setFeeId] = useCardFee();
  const [card, setCard] = useState({ pending: true, row: null, failed: false });
  const select = useCallback(next => {
    if (!['blue','official','card'].includes(next)) return;
    setMode(next);
    trackOfficialRateToggle(next === 'official');
  }, []);

  // Keep in-page jumps from the payment comparison working.
  useEffect(() => {
    const handle = e => select(e.detail);
    window.addEventListener('bolivia-blue:set-rate-mode', handle);
    return () => window.removeEventListener('bolivia-blue:set-rate-mode', handle);
  }, [select]);
  useEffect(() => {
    setMode('blue');
  }, [currency]);

  // One independent refresh for the card tab and the cash comparison below it.
  useEffect(() => {
    let disposed = false;
    let busy = false;
    const refresh = async () => {
      if (busy) return;
      busy = true;
      try {
        const row = await loadCardQuote();
        if (!disposed) setCard({ row, pending: false, failed: false });
      } catch {
        if (!disposed) setCard(prev => ({ ...prev, pending: false, failed: true }));
      } finally {
        busy = false;
      }
    };
    refresh();
    const timer = setInterval(refresh, 60000);
    return () => { disposed = true; clearInterval(timer); };
  }, []);

  const quote = homeQuote({ mode, currency, rate, card, feeId, language });
  const { buy, sell, available, stale, currency: unit } = quote;
  useEffect(() => {
    if (!available || stale || mode === 'card') return;
    trackRateCardView('buy', buy, unit, mode === 'official');
    trackRateCardView('sell', sell, unit, mode === 'official');
  }, [mode, buy, sell, available, stale, unit]);
  const usdBuy = rate?.buy_bob_per_usd, usdSell = rate?.sell_bob_per_usd;
  useEffect(() => {
    if (usdBuy && usdSell && !rate?.is_stale) trackRateUpdate(usdBuy, usdSell, 'USD', 'api');
  }, [usdBuy, usdSell, rate?.is_stale]);

  return {
    quote, select, setFeeId,
    cardRate: cardBase(card.row),
    cardUpdatedAt: card.failed || card.row?.is_stale ? null : card.row?.t,
  };
}

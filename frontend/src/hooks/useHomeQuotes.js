import { visiblePoll } from '../utils/visiblePoll.js';
import { useCallback, useEffect, useState } from 'react';
import { useCurrency } from '../contexts/CurrencyContext';
import { fetchCardRates } from '../utils/api';
import { siteCardQuote, withQuoteBackup } from '../utils/quoteBackup';
import { trackOfficialRateToggle, trackRateCardView, trackRateUpdate } from '../utils/analytics';
import { homeQuote, cardBase } from '../utils/homeQuote';
import useCardFee from './useCardFee';

function checkedCard(row) {
  const t = row?.t ?? row?.updated_at_iso;
  if (!cardBase(row) || !Number.isFinite(Date.parse(t)) || Date.parse(t) > Date.now() + 60000) {
    throw new Error('Invalid card quote');
  }
  return { ...row, t };
}

function loadCardQuote() {
  return withQuoteBackup(
    async () => checkedCard(await fetchCardRates()),
    async () => checkedCard(await siteCardQuote()),
  );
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
    const stop = visiblePoll(refresh, 60000);
    return () => { disposed = true; stop(); };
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

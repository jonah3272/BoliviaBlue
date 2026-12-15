import { dollarSeed, checkedUpdate } from '../utils/dollarSeed';
import React, { useState, useEffect, memo, useCallback, useMemo } from 'react';
import PageHead from './PageHead';
import useCardFee from '../hooks/useCardFee';
import { fetchBlueRate, fetchCardRates } from '../utils/api';
import { formatRate, formatCopThousand, formatDateTime, isStale } from '../utils/formatters';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';
import CrossSourceBadge from './CrossSourceBadge';
import { officialRateModel } from '../utils/officialRate';
import OfficialRateNote from './OfficialRateNote';
import { trackRateCardView, trackOfficialRateToggle, trackRateUpdate } from '../utils/analytics';
import {
  effectiveBobPerUsd
} from '../data/usCardIssuers';

/** Only fee % matters while Visa/MC/Amex share the same Wise proxy rate. */
const CARD_FEE_OPTIONS = [
  { id: '0', feePct: 0, labelEs: '0% FX', labelEn: '0% FX' },
  { id: '2.7', feePct: 0.027, labelEs: '2.7% FX', labelEn: '2.7% FX' },
  { id: '3', feePct: 0.03, labelEs: '3% FX', labelEn: '3% FX' }
];

function sideRate(data, currency, side) {
  const direct = Number(data?.[side]);
  if (Number.isFinite(direct) && direct > 0) return direct;
  const suffix = {
    BRL: 'brl',
    EUR: 'eur',
    COP: 'cop',
    PEN: 'pen',
    ARS: 'ars',
    CLP: 'clp',
  }[currency] || 'usd';
  const n = Number(data?.[`${side}_bob_per_${suffix}`]);
  return Number.isFinite(n) && n > 0 ? n : null;
}

function sharedCardBobPerUsd(cardRates) {
  if (!cardRates) return null;
  const rate =
    cardRates.visa_bob_per_usd ??
    cardRates.mastercard_bob_per_usd ??
    cardRates.amex_bob_per_usd ??
    null;
  return Number.isFinite(rate) ? rate : null;
}

const RateCard = memo(function RateCard({ type, rate, timestamp, isStaleData, isLoading, error, dailyChange, isOfficial, currency, language, showTimestampInCards = true }) {
  const languageContext = useLanguage();
  const t = languageContext?.t || ((key) => key || '');
  const isBuy = type === 'buy';
  const label = isBuy ? t('buy') : t('sell');
  const accent = isOfficial
    ? (isBuy ? 'border-l-gray-400' : 'border-l-gray-500')
    : (isBuy ? 'border-l-blue-500' : 'border-l-rose-500');
  const labelColor = isOfficial
    ? 'text-gray-600 dark:text-gray-400'
    : (isBuy ? 'text-blue-700 dark:text-blue-400' : 'text-rose-700 dark:text-rose-400');

  const changeValue = dailyChange ? parseFloat(dailyChange) : null;
  const changeColor = changeValue > 0 ? 'text-green-600' : changeValue < 0 ? 'text-red-600' : 'text-gray-500';
  const changeIcon = changeValue > 0 ? '↑' : changeValue < 0 ? '↓' : '';

  useEffect(() => {
    if (rate && !isLoading && !error) {
      trackRateCardView(type, rate, currency, isOfficial);
    }
  }, [rate, type, currency, isOfficial, isLoading, error]);

  if (isLoading) {
    return (
      <div className={`bg-white/80 dark:bg-gray-800/80 rounded-xl border border-gray-200/80 dark:border-gray-700 border-l-4 ${accent} p-4 sm:p-6 min-h-[168px] sm:min-h-[196px]`}>
        <div className="flex items-center justify-between mb-2 min-h-[1.25rem]">
          <div className="skeleton h-3 w-16" />
          <div className="skeleton h-3 w-12" />
        </div>
        <div className="skeleton h-12 sm:h-14 w-36 mb-2" />
        <div className="skeleton h-3 w-24 mt-2" />
        <div className="skeleton h-3 w-40 mt-3" />
      </div>
    );
  }

  if (error) {
    return (
      <div className={`bg-white/80 dark:bg-gray-800/80 rounded-xl border border-gray-200/80 dark:border-gray-700 border-l-4 ${accent} p-4 sm:p-6 min-h-[168px] sm:min-h-[196px]`}>
        <div className={`text-xs font-semibold uppercase tracking-wider ${labelColor} mb-1`}>{label}</div>
        <div className="text-red-500 text-xs">{error}</div>
        {currency === 'BRL' && (
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {language === 'es' ? 'BRL puede no estar disponible en Binance P2P en este momento.' : 'BRL may not be available on Binance P2P at this time.'}
          </div>
        )}
        {['COP', 'PEN', 'ARS', 'CLP'].includes(currency) && (
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-2">
            {language === 'es'
              ? `${currency} se deriva de USDT/${currency} en vivo. Si no hay ofertas P2P, usamos el spot — nunca un tipo inventado.`
              : `${currency} is derived from live USDT/${currency}. If P2P is empty we use the spot ticker — never an invented rate.`}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={`bg-white/90 dark:bg-gray-800/90 rounded-xl border border-gray-200/70 dark:border-gray-700/80 border-l-4 ${accent} p-4 sm:p-6 transition-colors min-h-[168px] sm:min-h-[196px]`}
      role="region"
      aria-label={`${label} rate: ${formatRate(rate, currency)} bolivianos per ${currency}`}
    >
      <div className="flex items-center justify-between mb-2 min-h-[1.25rem]">
        <div className={`text-xs font-semibold uppercase tracking-wider ${labelColor}`}>{label}</div>
        <div className="flex gap-1.5 min-h-[1.25rem]">
          {isStaleData && (
            <span className="px-1.5 py-0.5 text-xs bg-amber-100 dark:bg-amber-900 text-amber-800 dark:text-amber-200 rounded">
              {t('stale')}
            </span>
          )}
          {!isOfficial && changeValue !== null && (
            <span className={`text-xs font-medium tabular-nums ${changeColor}`}>
              {changeIcon}{Math.abs(changeValue).toFixed(2)}%
            </span>
          )}
        </div>
      </div>

      <div className="mb-1">
        <div className="font-mono text-5xl sm:text-6xl md:text-7xl font-bold text-gray-900 dark:text-white leading-none tracking-tight tabular-nums min-h-[3rem] sm:min-h-[3.75rem] md:min-h-[4.5rem]">
          {formatRate(rate, currency)}
        </div>
        <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-2 font-medium min-h-[1.25rem]">
          {language === 'es' ? `Bs. por ${currency}` : `Bs. per ${currency}`}
          {['COP', 'ARS', 'CLP'].includes(currency) && Number.isFinite(Number(rate)) ? (
            <span className="block text-xs font-normal mt-0.5">
              {language === 'es'
                ? `1.000 ${currency} ≈ ${formatCopThousand(rate)} Bs`
                : `1,000 ${currency} ≈ ${formatCopThousand(rate)} Bs`}
            </span>
          ) : null}
        </div>
      </div>

      <div className="text-xs text-gray-500 dark:text-gray-400 mt-3 min-h-[1rem]">
        {showTimestampInCards && timestamp
          ? `${t('updated')}: ${formatDateTime(timestamp)}`
          : '\u00a0'}
      </div>
    </div>
  );
});

function BlueRateCards({ showOfficial = false, setShowOfficial, showTimestampInCards = true, showCrossSourceBadge = true, includeExchangeSchema = true }) {
  const languageContext = useLanguage();
  const t = languageContext?.t || ((key) => key || '');
  const language = languageContext?.language || 'es';
  const { currency } = useCurrency();
  const [loadedData, setData] = useState(() => currency === 'USD' ? dollarSeed() : null);
  const [cardRates, setCardRates] = useState(null);
  const [cardError, setCardError] = useState(null);
  const [isCardLoading, setIsCardLoading] = useState(true);
  const [requestLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [issuerId, setIssuerId] = useCardFee();
  
  const [internalShowOfficial, setInternalShowOfficial] = useState(false);
  const effectiveShowOfficial = setShowOfficial !== undefined ? showOfficial : internalShowOfficial;
  const effectiveSetShowOfficial = setShowOfficial !== undefined ? setShowOfficial : setInternalShowOfficial;

  // rateMode: blue | official | card — card keeps chart on blue (showOfficial false)
  const [rateMode, setRateMode] = useState(effectiveShowOfficial ? 'official' : 'blue');

  useEffect(() => {
    if (effectiveShowOfficial && rateMode !== 'official') {
      setRateMode('official');
    } else if (!effectiveShowOfficial && rateMode === 'official') {
      setRateMode('blue');
    }
  }, [effectiveShowOfficial]); // eslint-disable-line react-hooks/exhaustive-deps

  const setMode = useCallback((mode) => {
    setRateMode(mode);
    if (mode === 'official') {
      effectiveSetShowOfficial(true);
      trackOfficialRateToggle(true);
    } else {
      effectiveSetShowOfficial(false);
      if (mode === 'blue') trackOfficialRateToggle(false);
    }
  }, [effectiveSetShowOfficial]);

  useEffect(() => {
    const onMode = (e) => {
      const mode = e?.detail;
      if (mode === 'blue' || mode === 'official' || mode === 'card') setMode(mode);
    };
    window.addEventListener('bolivia-blue:set-rate-mode', onMode);
    return () => window.removeEventListener('bolivia-blue:set-rate-mode', onMode);
  }, [setMode]);

  const abortControllerRef = React.useRef(null);
  const currentCurrencyRef = React.useRef(currency);
  const dataRef = React.useRef(loadedData);
  // A currency change renders before the debounced request starts. Never label
  // a previous currency's quote (or stale fallback) as the new currency.
  const data = loadedData?.currency === currency ? loadedData : null;
  const isLoading = !data && (requestLoading || currentCurrencyRef.current !== currency);

  const loadData = useCallback(async (targetCurrency, { silent = false } = {}) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    const abortController = new AbortController();
    abortControllerRef.current = abortController;
    currentCurrencyRef.current = targetCurrency;

    if (!silent) {
      setIsLoading(true);
      setIsCardLoading(true);
    }
    setError(null);

    const isCurrentRequest = () =>
      !abortController.signal.aborted && currentCurrencyRef.current === targetCurrency;

    // Card FX has its own lookup/refresh service. A slow or unavailable card
    // quote must not keep an already available P2P quote behind a skeleton.
    fetchCardRates()
      .then((cards) => {
        if (!isCurrentRequest()) return;
        setCardRates(cards);
        setCardError(null);
      })
      .catch((err) => {
        if (!isCurrentRequest()) return;
        console.warn('Card rates fetch failed:', err.message);
        setCardError(err.message);
      })
      .finally(() => {
        if (isCurrentRequest()) setIsCardLoading(false);
      });

    try {
      const result = await fetchBlueRate(targetCurrency);
      
      if (isCurrentRequest()) {
        const update = targetCurrency === 'USD' ? checkedUpdate(result, dataRef.current) : result;
        const nextData = { ...update, currency: targetCurrency };
        setData(nextData);
        dataRef.current = nextData;
        setError(null);
        
        if (result?.buy_bob_per_usd && result?.sell_bob_per_usd) {
          trackRateUpdate(
            result.buy_bob_per_usd,
            result.sell_bob_per_usd,
            targetCurrency,
            'api'
          );
        }
      }
    } catch (err) {
      if (err.name === 'AbortError' || abortController.signal.aborted) {
        return;
      }
      
      if (currentCurrencyRef.current === targetCurrency) {
        console.error('Error loading rate:', err);
        if (dataRef.current?.currency === targetCurrency) {
          setData({ ...dataRef.current, is_stale: true });
          setError(null);
        } else {
          setError(err.message || t('error'));
        }
      }
    } finally {
      if (!abortController.signal.aborted && currentCurrencyRef.current === targetCurrency) {
        setIsLoading(false);
      }
    }
  }, [t]);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      loadData(currency);
    }, 100);
    
    const interval = setInterval(() => {
      loadData(currency, { silent: true });
    }, 60000);
    
    return () => {
      clearTimeout(timeoutId);
      clearInterval(interval);
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [currency, loadData]);

  const isDataStale = useMemo(() => 
    data?.updated_at_iso ? (isStale(data.updated_at_iso) || data.is_stale) : false,
    [data?.updated_at_iso, data?.is_stale]
  );

  const official = officialRateModel(data, language);
  const buyChange = data?.buy_change_24h;
  const sellChange = data?.sell_change_24h;

  const feeOption = useMemo(
    () => CARD_FEE_OPTIONS.find((o) => o.id === issuerId) || CARD_FEE_OPTIONS[0],
    [issuerId]
  );
  const networkRate = useMemo(() => sharedCardBobPerUsd(cardRates), [cardRates]);
  const effectiveRate = useMemo(
    () => effectiveBobPerUsd(networkRate, feeOption.feePct),
    [networkRate, feeOption.feePct]
  );
  const blueMid = useMemo(() => {
    const buy = data?.buy ?? data?.buy_bob_per_usd;
    const sell = data?.sell ?? data?.sell_bob_per_usd;
    if (!Number.isFinite(buy) || !Number.isFinite(sell)) return null;
    return (buy + sell) / 2;
  }, [data]);
  const vsBluePct = useMemo(() => {
    // Card FX is always BOB/USD; the selected P2P quote can use another unit.
    if (currency !== 'USD' || !effectiveRate || !blueMid || blueMid <= 0) return null;
    return ((effectiveRate - blueMid) / blueMid) * 100;
  }, [currency, effectiveRate, blueMid]);

  const exchangeRateSchema = useMemo(() => data && data.buy_bob_per_usd && data.sell_bob_per_usd ? {
    "@context": "https://schema.org",
    "@type": "ExchangeRateSpecification",
    "currency": "BOB",
    "exchangeCurrency": "USD",
    "currentExchangeRate": {
      "@type": "UnitPriceSpecification",
      "price": ((data.buy_bob_per_usd + data.sell_bob_per_usd) / 2).toFixed(4),
      "priceCurrency": "BOB",
      "unitCode": "USD"
    },
    "validFrom": data.updated_at_iso,
    "rateType": "Blue Market (Parallel)",
    "exchangeRateSpread": (data.sell_bob_per_usd - data.buy_bob_per_usd).toFixed(4)
  } : null, [data, rateMode]);

  const modeBtn = (mode, active, label, aria) => (
    <button
      key={mode}
      type="button"
      onClick={() => setMode(mode)}
      className={`px-3 sm:px-5 py-2.5 sm:py-3 rounded-lg font-semibold text-xs sm:text-sm transition-all duration-200 min-w-[96px] sm:min-w-[140px] touch-manipulation ${
        active
          ? mode === 'blue'
            ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-md border-2 border-blue-200 dark:border-blue-600'
            : mode === 'card'
              ? 'bg-white dark:bg-gray-700 text-emerald-700 dark:text-emerald-400 shadow-md border-2 border-emerald-200 dark:border-emerald-700'
              : 'bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300 shadow-md border-2 border-gray-300 dark:border-gray-600'
          : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200'
      }`}
      aria-label={aria}
      aria-pressed={active}
    >
      {label}
    </button>
  );

  const description =
    rateMode === 'card'
      ? t('cardRateDescription')
      : rateMode === 'official'
        ? t('officialRateDescription')
        : language === 'es' ? 'Mercado paralelo — referencia P2P' : 'Parallel market — P2P reference';

  return (
    <div className="space-y-6">
      {includeExchangeSchema && exchangeRateSchema && (
        <PageHead>
          <script type="application/ld+json">
            {JSON.stringify(exchangeRateSchema)}
          </script>
        </PageHead>
      )}
      
      <div className="flex items-center justify-center mb-6 min-h-[3.25rem]" data-rate-mode-tabs>
        <div className="inline-flex flex-wrap items-center justify-center gap-1 bg-gray-100 dark:bg-gray-800 rounded-xl p-1.5 shadow-inner border border-gray-200 dark:border-gray-700">
          {modeBtn(
            'blue',
            rateMode === 'blue',
            t('blueMarketShort'),
            language === 'es' ? 'Mostrar tipo de cambio del mercado paralelo' : 'Show parallel market exchange rate'
          )}
          {modeBtn(
            'official',
            rateMode === 'official',
            t('officialRateShort'),
            language === 'es' ? 'Mostrar tipo de cambio oficial' : 'Show official exchange rate'
          )}
          {modeBtn(
            'card',
            rateMode === 'card',
            t('cardRateShort'),
            language === 'es' ? 'Mostrar tasa de tarjeta US' : 'Show US card exchange rate'
          )}
        </div>
      </div>

      <p className="mt-3 text-center text-xs leading-relaxed text-gray-600 dark:text-gray-400 max-w-3xl mx-auto min-h-[2.5rem]">
        {description}
      </p>
      {rateMode === 'blue' && showCrossSourceBadge && (
        <CrossSourceBadge
          sourcesUsed={data?.sources_used}
          className="mt-2"
        />
      )}

      {rateMode === 'blue' && (
        <div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            <RateCard
              type="buy"
              rate={sideRate(data, currency, 'buy')}
              timestamp={data?.updated_at_iso}
              isStaleData={isDataStale}
              isLoading={isLoading}
              error={error}
              dailyChange={buyChange}
              currency={currency}
              language={language}
              showTimestampInCards={showTimestampInCards}
            />
            <RateCard
              type="sell"
              rate={sideRate(data, currency, 'sell')}
              timestamp={data?.updated_at_iso}
              isStaleData={isDataStale}
              isLoading={isLoading}
              error={error}
              dailyChange={sellChange}
              currency={currency}
              language={language}
              showTimestampInCards={showTimestampInCards}
            />
          </div>
        </div>
      )}

      {rateMode === 'official' && (
        <div>
          <p className="text-xs text-center text-gray-600 dark:text-gray-400 mb-3"><OfficialRateNote rate={official} language={language} /></p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-4xl mx-auto">
            <RateCard
              type="buy"
              rate={official.official_buy}
              timestamp={null}
              isStaleData={official.stale}
              isLoading={isLoading}
              error={error}
              isOfficial={true}
              currency="USD"
              language={language}
              showTimestampInCards={showTimestampInCards}
            />
            <RateCard
              type="sell"
              rate={official.official_sell}
              timestamp={null}
              isStaleData={official.stale}
              isLoading={isLoading}
              error={error}
              isOfficial={true}
              currency="USD"
              language={language}
              showTimestampInCards={showTimestampInCards}
            />
          </div>
        </div>
      )}

      {rateMode === 'card' && (
        <div className="max-w-4xl mx-auto space-y-4">
          {currency !== 'USD' && (
            <p className="text-center text-xs text-amber-700 dark:text-amber-300">
              {language === 'es'
                ? 'Las tasas de tarjeta US se muestran en BOB por USD. Seleccioná USD para comparar con la referencia P2P en la misma unidad.'
                : 'US card rates are shown as BOB per USD. Select USD to compare with the P2P reference in the same units.'}
            </p>
          )}

          <div className="flex flex-wrap justify-center gap-2" role="listbox" aria-label={t('cardRateSelectFee')}>
            {CARD_FEE_OPTIONS.map((item) => {
              const active = item.id === issuerId;
              const label = language === 'es' ? item.labelEs : item.labelEn;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => setIssuerId(item.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium touch-manipulation transition-colors border ${
                    active
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-600 hover:border-emerald-400'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div
            className="bg-white/90 dark:bg-gray-800/90 rounded-xl border border-emerald-300/70 dark:border-emerald-800 p-4 sm:p-6 transition-opacity duration-300"
            key={`${issuerId}-${effectiveRate}`}
          >
            <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 uppercase tracking-wider mb-2">
              {t('cardRateEffective')}
            </div>

            {isCardLoading ? (
              <div className="skeleton h-14 w-40 mb-2" />
            ) : effectiveRate == null ? (
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {cardError || t('cardRateUnavailable')}
              </div>
            ) : (
              <>
                <div className="font-mono text-5xl sm:text-6xl md:text-7xl font-bold text-gray-900 dark:text-white leading-none tracking-tight tabular-nums">
                  {formatRate(effectiveRate, 'USD')}
                </div>
                <div className="text-xs sm:text-sm text-gray-600 dark:text-gray-400 mt-1 font-medium">
                  {language === 'es' ? 'Bs. por USD' : 'Bs. per USD'}
                </div>
                <div className="mt-3 text-xs text-gray-600 dark:text-gray-400 space-y-1">
                  {cardError && (
                    <p role="status" className="text-amber-700 dark:text-amber-300">
                      {language === 'es'
                        ? 'No se pudo actualizar la tasa de tarjeta. Se muestra la lectura anterior.'
                        : 'The card rate could not be refreshed. Showing the previous reading.'}
                    </p>
                  )}
                  <div>
                    {t('cardRateBase')}: {networkRate != null ? formatRate(networkRate, 'USD') : '—'}
                    {' · '}
                    {t('cardRateFee')}: {(feeOption.feePct * 100).toFixed(feeOption.feePct ? 1 : 0)}%
                  </div>
                  {String(cardRates?.source || '').includes('wise') && (
                    <div className="text-amber-700 dark:text-amber-300">{t('cardRateEstimateNote')}</div>
                  )}
                  {cardRates?.source &&
                    !String(cardRates.source).includes('wise') &&
                    !String(cardRates.source).includes('mid-market') &&
                    cardRates.source !== 'none' && (
                    <div className="text-emerald-700 dark:text-emerald-300">{t('cardRateNetworkNote')}</div>
                  )}
                  {vsBluePct != null && (
                    <div className="text-sm font-semibold text-gray-800 dark:text-gray-200">
                      {t('cardRateVsBlue')}:{' '}
                      <span className={vsBluePct >= 0 ? 'text-green-600' : 'text-red-600'}>
                        {vsBluePct >= 0 ? '+' : ''}
                        {vsBluePct.toFixed(2)}%{' '}
                        ({vsBluePct === 0 ? (language === 'es' ? 'igual' : 'equal') : vsBluePct > 0 ? t('cardRateBetter') : t('cardRateWorse')})
                      </span>
                      <div className="mt-1 text-xs font-normal text-gray-600 dark:text-gray-400">
                        {vsBluePct >= 0.3
                          ? (language === 'es'
                            ? 'La estimación con la comisión elegida está por encima del punto medio P2P. No es una comparación con efectivo.'
                            : 'The estimate with the selected fee is above the P2P midpoint. This is not a cash comparison.')
                          : vsBluePct <= -0.3
                            ? (language === 'es'
                              ? 'La estimación con la comisión elegida está por debajo del punto medio P2P. Confirmá el precio y los cargos de tu operación.'
                              : 'The estimate with the selected fee is below the P2P midpoint. Confirm your transaction’s price and charges.')
                            : (language === 'es'
                              ? 'Referencias cercanas: revisá la tasa final y todos los cargos.'
                              : 'Close references: check the final rate and all charges.')}
                      </div>
                    </div>
                  )}
                  {showTimestampInCards && cardRates?.t && (
                    <div>
                      {t('updated')}: {formatDateTime(cardRates.t)}
                      {cardRates.source ? ` · ${cardRates.source}` : ''}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default BlueRateCards;

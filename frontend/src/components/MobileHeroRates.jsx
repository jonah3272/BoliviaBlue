import { estimateSale } from '../utils/estimateSale.js';
import { homeConversionCopy } from '../utils/homeConversionCopy';
import { formatDateTime } from '../utils/formatters';

function Movement({ value, stale }) {
  if (stale || value == null || !Number.isFinite(Number(value))) return null;
  const pc = Number(value);
  return <span className="bb-change" title="24 h">{pc > 0 ? '+' : ''}{pc.toFixed(2)}% <span className="sr-only">24 h</span></span>;
}

/** Keep the homepage quote rows present while RateContext settles at every width. */
export default function MobileHeroRates({ live, rate, loading, error, language }) {
  const es = language === 'es';
  const conversionCopy = homeConversionCopy(language);
  const observed = formatDateTime(rate?.updated_at_iso, es ? 'es-BO' : 'en-US');
  const hasQuote = Boolean(live.buyStr && live.sellStr);
  const pending = !hasQuote && loading && !error;
  const conversion = hasQuote ? estimateSale(100, rate?.buy_bob_per_usd ?? rate?.buy) ?? live.times(100) : null;
  const age = Date.now() - Date.parse(rate?.updated_at_iso);
  const sale = hasQuote && observed && !rate?.is_stale && !error && age >= 0 && age <= 45 * 60000
    ? estimateSale(100, rate?.sell_bob_per_usd ?? rate?.sell) : null;
  const state = hasQuote ? (rate?.is_stale ? 'stale' : 'ready') : pending ? 'loading' : 'unavailable';

  return (
    <div data-mobile-hero-rates data-home-hero-rates data-state={state} aria-busy={pending}>
      <p data-home-rate-line className="mt-2 flex min-h-16 flex-col justify-center gap-x-1 text-2xl font-bold leading-8 tabular-nums text-gray-900 dark:text-white min-[400px]:min-h-8 min-[400px]:flex-row md:min-h-10 md:text-4xl md:leading-10">
        <span><small>{es ? 'Compra' : 'Buy'} <Movement value={rate?.buy_change_24h} stale={rate?.is_stale} /></small> <strong data-live-buy>{live.buyStr || '—'}</strong></span>{' '}
        <span><small>{es ? 'Venta' : 'Sell'} <Movement value={rate?.sell_change_24h} stale={rate?.is_stale} /></small> <strong data-live-sell>{live.sellStr || '—'}</strong></span>
      </p>
      <p data-home-conversion className="mt-2 min-h-5 text-sm font-semibold leading-5 md:min-h-7 md:text-lg md:leading-7 text-gray-800 dark:text-gray-200">
        {sale && <span className="block" data-home-sale>{conversionCopy.sale} {sale} Bs</span>}
        {conversionCopy.prefix} {conversion || '—'} Bs
        <span className="mt-1 block text-xs font-normal leading-4 text-gray-500 dark:text-gray-400">{conversionCopy.note}</span>
      </p>
      <p data-home-observation className={`mt-1 min-h-8 text-xs leading-4 ${error && !rate ? 'text-amber-700 dark:text-amber-300' : 'text-gray-500 dark:text-gray-400'}`}>
        {observed ? (
          <>
            <span className="block">
              {es ? 'Lectura P2P' : 'P2P reading'}:{' '}
              <time dateTime={rate.updated_at_iso}>{observed}</time>
            </span>{' '}
            <span className="block">
              {es ? '(hora de Bolivia)' : '(Bolivia time)'}
              {rate?.is_stale ? (es ? ' · dato desactualizado' : ' · stale reading') : ''}
            </span>
          </>
        ) : error && !rate ? (
          <>
            <span className="block">{es ? 'No hay una lectura nueva.' : 'No new reading yet.'}</span>{' '}
            <span className="block">{es ? 'Reintentando…' : 'Retrying…'}</span>
          </>
        ) : (
          <span>
            {hasQuote
              ? (es ? 'Hora de lectura no disponible.' : 'Reading time unavailable.')
              : pending
                ? (es ? 'Cargando lectura P2P…' : 'Loading P2P reading…')
                : (es ? 'Lectura P2P no disponible.' : 'P2P reading unavailable.')}
          </span>
        )}
      </p>
    </div>
  );
}

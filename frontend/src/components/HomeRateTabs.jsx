import { useRef } from 'react';
import { formatDateTime, formatRate } from '../utils/formatters';
import { quoteExample } from '../utils/homeQuote';

const modes = ['blue', 'official', 'card'];

export function HomeRateTabs({ language, mode, select }) {
  const es = language === 'es';
  const list = useRef(null);
  const labels = es ? ['Paralelo', 'Oficial', 'Tarjeta'] : ['Parallel', 'Official', 'Card'];
  const keyDown = event => {
    const i = modes.indexOf(mode);
    const next = { ArrowRight: (i + 1) % 3, ArrowLeft: (i + 2) % 3, Home: 0, End: 2 }[event.key];
    if (!Number.isInteger(next)) return;
    event.preventDefault();
    select(modes[next]);
    list.current.children[next].focus();
  };
  return (
    <div ref={list} className="bb-tabs" role="tablist" data-rate-mode-tabs
      aria-label={es ? 'Tipo de cambio' : 'Exchange rate'} onKeyDown={keyDown}>
      {modes.map((key, i) => (
        <button key={key} type="button" role="tab" id={`home-tab-${key}`}
          aria-controls="home-quote" aria-selected={mode === key} tabIndex={mode === key ? 0 : -1}
          onClick={() => select(key)}>{labels[i]}</button>
      ))}
    </div>
  );
}

export function HomeReference({ quote, language, setFeeId, loading, mid }) {
  const es = language === 'es';
  const { mode, available, stale, at, unit, bcb, buy, sell, currency } = quote;
  const card = mode === 'card';
  const official = mode === 'official';
  const example = quoteExample(quote);
  const observed = formatDateTime(at, es ? 'es-BO' : 'en-US');
  const waiting = card ? quote.pending : loading;
  const difference = card && !stale && mid > 0 && available ? (buy / mid - 1) * 100 : null;
  const source = official ? 'BCB' : card ? (quote.wise ? 'Wise' : es ? 'Tarjeta' : 'Card') : currency;
  const intro = official
    ? (es ? 'Tipo de cambio oficial' : 'Official reference rate')
    : card ? (es ? 'Tasa con comisión' : 'Rate after fee') : null;
  const note = official
    ? (es ? 'Referencia del BCB. Tu banco puede aplicar otra tasa.' : 'Your bank may use a different rate from the BCB reference.')
    : card ? (es ? 'Estimación para pagos en Bs. Confirmá la tasa de tu banco.' : 'Estimate for purchases in Bs. Check your bank’s final rate.')
    : (es ? 'Referencia de mercado antes de comisiones.' : 'Market reference before fees.');
  return (
    <>
      <div data-home-hero-rates data-state={available ? stale ? 'stale' : 'ready' : waiting ? 'loading' : 'unavailable'} aria-busy={waiting && !available}>
        {!available ? (
          <p className="bb-empty" role="status">{waiting
            ? (es ? 'Consultando la cotización…' : 'Checking the rate…')
            : (es ? `Sin cotización disponible para ${source}.` : `No quote available for ${source}.`)}</p>
        ) : (
          <>
            {intro && buy === sell ? (
              <p className="bb-single">
                <small>{intro}{difference != null && ` · ${difference > 0 ? '+' : ''}${difference.toFixed(2)}% vs. P2P`}</small>
                <strong><span>Bs</span> {example.value}</strong>
              </p>
            ) : (
              <p data-home-rate-line className={buy < 0.1 ? 'bb-small-unit' : undefined}>
                <span><small>{es ? 'Compra' : 'Buy'}</small><strong>{example.value}</strong></span>
                <span><small>{es ? 'Venta' : 'Sell'}</small><strong>{formatRate(sell, currency)}</strong></span>
              </p>
            )}
            <p data-home-conversion className="font-semibold">
              {example.amount} {unit} ≈ {example.bob} Bs
              <span className="mt-1 block font-normal">{note}</span>
            </p>
            <p data-home-observation>
              {source} · <time dateTime={at}>{observed}</time> {es ? '(hora de Bolivia)' : '(Bolivia time)'}
            </p>
          </>
        )}
      </div>
      {card && (
        <div className="bb-board bb-fees">
          <span>{es ? 'Comisión FX' : 'FX fee'}{available && <small className="block">Base {Number(quote.base.toFixed(4))}</small>}</span>
          <div role="group" aria-label={es ? 'Comisión de tarjeta' : 'Card fee'}>
            {['0','2.7','3'].map(fee => (
              <button key={fee} type="button" aria-pressed={quote.feeId === fee} onClick={() => setFeeId(fee)}>{fee}%</button>
            ))}
          </div>
        </div>
      )}
      {official && available && (
        <div className="bb-board">
          <span>{es ? 'Fecha BCB' : 'BCB date'} · <time dateTime={bcb.official_source_date}>{bcb.official_source_date}</time></span>
          <a href={bcb.official_observation.source_url} target="_blank" rel="noreferrer">{es ? 'Fuente BCB' : 'BCB source'} ↗</a>
        </div>
      )}
      {stale && <strong className="bb-warning">{es ? 'Última lectura disponible, actualización pendiente.' : 'Last available reading, update pending.'}</strong>}
    </>
  );
}

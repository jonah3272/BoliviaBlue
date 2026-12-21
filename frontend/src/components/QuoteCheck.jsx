import { useState } from 'react';
import { quoteCheck } from '../utils/quoteCheck.js';

export default function QuoteCheck({ es, amount, buying, reference }) {
  const [offer, setOffer] = useState('');
  const [fee, setFee] = useState('');
  const result = quoteCheck(amount, buying, reference, offer, fee);
  const field = (label, value, update, placeholder) => (
    <label className="block text-sm font-medium">{label}
      <input className="block mt-1 px-3 min-h-11 w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 dark:border-slate-600 text-base tabular-nums"
        inputMode="decimal" autoComplete="off" maxLength={16} placeholder={placeholder}
        value={value} onChange={event => update(event.target.value)} />
    </label>
  );
  return <details className="max-w-3xl mx-auto my-3 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-slate-900 text-slate-900 dark:text-white px-4">
    <summary className="cursor-pointer py-3 font-semibold">
      {es ? '¿Te conviene la oferta? Compará con comisión' : 'Check an offer after fees'}
    </summary>
    <p className="text-sm">{es ? 'Monto de la calculadora' : 'Calculator amount'} · <b>{amount} {buying ? 'BOB' : 'USDT'}</b>
      {es ? ' · Comparación con la referencia P2P sin comisión.' : ' · Compared with the P2P reference before fees.'}</p>
    <div className="my-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
      {field(es ? 'Tu oferta (Bs por USDT)' : 'Your rate (Bs per USDT)', offer, setOffer, es ? 'Ingresá el precio' : 'Enter rate')}
      {field(es ? 'Comisión total (Bs)' : 'Total fee (Bs)', fee, setFee, '0')}
    </div>
    <output className="block pb-4 tabular-nums text-sm" aria-live="polite">
      {result ? <>
        <strong className="block text-lg">{es ? 'Recibís' : 'You get'} {result.net} {result.unit}</strong>
        P2P · {result.base} {result.unit} · {result.delta === 0 ? (es ? 'Sin diferencia' : 'No difference')
          : <b>{result.difference} {result.unit} {result.delta > 0 ? (es ? 'más' : 'more') : (es ? 'menos' : 'less')}</b>}
      </> : offer && (es ? 'Revisá el precio y la comisión. El resultado debe ser positivo.' : 'Check the price and fee. The result must be positive.')}
    </output>
  </details>;
}

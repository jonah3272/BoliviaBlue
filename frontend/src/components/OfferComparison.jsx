import { useState } from 'react';
import { compareOffers } from '../utils/offerComparison.js';

const example = [{ price: '12.00', fee: '12' }, { price: '12.05', fee: '0' }];
const input = 'mt-1 block w-full rounded-lg border border-slate-300 bg-white dark:bg-slate-900 px-3 py-2 text-base tabular-nums';
export default function OfferComparison({ language }) {
  const es = language === 'es';
  const [amount, setAmount] = useState('100');
  const [side, setSide] = useState('buy');
  const [offers, setOffers] = useState(example);
  const result = compareOffers(amount, offers, side);
  const fmt = n => 'Bs ' + (n / 100).toLocaleString(es ? 'es-BO' : 'en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2});
  const buy = side === 'buy';
  return <section className="max-w-3xl mx-auto rounded-2xl border border-sky-200 bg-sky-50 dark:bg-slate-800 p-4 sm:p-6 space-y-4 text-slate-900 dark:text-slate-100">
    <h2 className="text-xl font-bold">{es ? '¿Cuál oferta te conviene?' : 'Which offer gives you a better deal?'}</h2>
    <p className="text-sm">{es ? 'Reemplazá los valores de ejemplo por dos ofertas para el mismo monto. Ingresá la comisión total en bolivianos, sin separador de miles.' : 'Replace the examples with two offers for the same amount. Enter each total fee in bolivianos, without thousands separators.'}</p>
    <div className="grid grid-cols-2 gap-3 text-sm">
      <label>{es ? 'Quiero' : 'I want to'}<select className={input} value={side} onChange={e => setSide(e.target.value)}>
        <option value="buy">{es ? 'Comprar' : 'Buy'}</option><option value="sell">{es ? 'Vender' : 'Sell'}</option>
      </select></label>
      <label>{es ? 'Monto en USDT' : 'Amount in USDT'}<input className={input} inputMode="decimal" value={amount} onChange={e => setAmount(e.target.value)} /></label>
      {offers.map((offer, i) => <fieldset key={i} className="min-w-0 space-y-2">
        <legend className="font-bold">{es ? 'Oferta' : 'Offer'} {i ? 'B' : 'A'}</legend>
        {['price', 'fee'].map(key => <label className="block" key={key}>
          {key === 'price' ? 'Bs / USDT' : es ? 'Comisión (Bs)' : 'Fee (Bs)'}
          <input className={input} inputMode="decimal" value={offer[key]} onChange={e => {
            const value = e.target.value;
            setOffers(prev => prev.map((row, j) => i === j ? {...row, [key]: value} : row));
          }} />
        </label>)}
        <p>{buy ? (es ? 'Pagás' : 'You pay') : (es ? 'Recibís' : 'You receive')} <strong className="block tabular-nums break-words">{result ? fmt(result.totals[i]) : '—'}</strong></p>
      </fieldset>)}
    </div>
    <p role="status" className="font-semibold">{!result
      ? (es ? 'Revisá montos y comisiones. Usá hasta 4 decimales para el precio y 2 para el monto y la comisión.' : 'Check amounts and fees. Use up to 4 decimals for prices and 2 for the amount and fees.')
      : !result.winner ? (es ? 'Las dos ofertas dan el mismo total.' : 'Both offers have the same total.')
      : es ? `Con la oferta ${result.winner} ${buy ? 'pagás' : 'recibís'} ${fmt(result.savings)} ${buy ? 'menos' : 'más'}.`
      : `With offer ${result.winner} you ${buy ? 'pay' : 'receive'} ${fmt(result.savings)} ${buy ? 'less' : 'more'}.`}</p>
    <button type="button" className="text-sm underline" onClick={() => { setSide('buy'); setAmount('100'); setOffers(example); }}>{es ? 'Restaurar ejemplo' : 'Reset example'}</button>
  </section>;
}

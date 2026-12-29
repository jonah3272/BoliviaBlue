import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { cashCopy, cents, compareCash } from '../data/cashQuote.js';

// Create an offline image only on request. Never include either desk's offer.
function saveCard(question) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.fillStyle = '#f0f9ff';
  ctx.fillRect(0, 0, 1080, 1080);
  ctx.fillStyle = '#0369a1';
  ctx.font = 'bold 38px sans-serif';
  ctx.fillText('USD  →  BOB     /     EFECTIVO', 72, 112);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 68px sans-serif';
  let line = '';
  let y = 250;
  for (const word of question.split(' ')) {
    if (ctx.measureText(line + word).width > 936) {
      ctx.fillText(line.trim(), 72, y);
      y += 88;
      line = '';
    }
    line += word + ' ';
  }
  ctx.fillText(line.trim(), 72, y);
  ctx.font = '36px sans-serif';
  ctx.fillText('www.boliviablue.com/bolivia-money-guide', 72, 992);
  const link = document.createElement('a');
  link.href = canvas.toDataURL('image/png');
  link.download = 'BoliviaBlue-USD-BOB.png';
  link.click();
  return true;
}

export default function CashQuoteCard({ language }) {
  const es = language === 'es';
  const copy = cashCopy(language);
  const section = useRef(null);
  const { hash } = useLocation();
  const [amount, setAmount] = useState('100');
  const [offers, setOffers] = useState(['', '']);
  const [fallback, setFallback] = useState(false);
  const result = compareCash(amount, ...offers);
  const format = (value, digits) => value.toLocaleString(es ? 'es-BO' : 'en-US',
    { minimumFractionDigits: digits, maximumFractionDigits: digits, useGrouping: false });
  useEffect(() => {
    if (hash === '#cash-quote') section.current?.scrollIntoView();
  }, [hash]);

  function field(label, value, change, required = false) {
    const invalid = (required || value !== '') && !cents(value);
    return <label key={label} className="block min-w-0 text-sm font-medium">
      {label}
      <input className="block mt-1 w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-base text-gray-900"
        inputMode="decimal" autoComplete="off" value={value} aria-invalid={invalid}
        onChange={event => change(event.target.value)} />
      {invalid && <span role="alert" className="block mt-1 text-red-700 dark:text-red-300">
        {es ? 'Usá un número positivo, sin separador de miles, con hasta 7 enteros y 2 decimales.'
          : 'Enter a positive amount with up to 7 whole digits and 2 decimals. Omit thousands separators.'}
      </span>}
    </label>;
  }

  return <section ref={section} id="cash-quote" aria-labelledby="cash-heading"
    className="scroll-mt-24 my-8 space-y-4 rounded-2xl border border-sky-300 p-4 sm:p-6 text-gray-900 dark:text-gray-100">
    <h2 id="cash-heading" className="text-2xl font-bold">{copy.title}</h2>
    <p>{copy.intro}</p>
    {field(es ? 'Dólares que entregás (USD)' : 'Dollars you hand over (USD)', amount, next => {
      setAmount(next);
      setOffers(['', '']);
    }, true)}
    {result && <>
      <div className="rounded-xl bg-sky-50 p-4 text-slate-900">
        <p lang="es" className="text-xl font-bold">{result.question}</p>
        {copy.translation && <p className="mt-2">{copy.translation}</p>}
        <button type="button" className="mt-4 rounded-lg bg-sky-800 px-4 py-3 text-white"
          onClick={() => setFallback(!saveCard(result.question))}>
          {es ? 'Guardar pregunta en imagen' : 'Save question as an offline image'}
        </button>
        {fallback && <p role="status">{es ? 'Hacé una captura de pantalla.' : 'Take a screenshot instead.'}</p>}
      </div>
      <p>{es ? 'Ingresá los totales netos. Al cambiar los dólares se borran las ofertas.'
        : 'Enter the final amounts after fees. Changing USD clears both offers.'}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {['A', 'B'].map((desk, i) => field(
          desk + (es ? ' · Total neto (BOB)' : ' · Net payout (BOB)') + (i ? (es ? ' (opcional)' : ' (optional)') : ''),
          offers[i], next => setOffers(offers.map((offer, j) => i === j ? next : offer))
        ))}
      </div>
      <output className="block space-y-1" aria-live="polite">
        {result.rates.map((rate, i) => rate !== null && <span key={i} className="block">
          {i ? 'B' : 'A'} · {rate < 0.0001 ? '< ' + format(0.0001, 4) : format(rate, 4)} BOB/USD
        </span>)}
        {result.difference !== null && <strong className="block">{result.difference === 0
          ? (es ? 'Recibís lo mismo en ambos lugares.' : 'Both pay the same amount.')
          : (result.difference > 0 ? 'A' : 'B') + (es ? ' paga ' : ' pays ') +
            format(Math.abs(result.difference) / 100, 2) + (es ? ' BOB más.' : ' BOB more.')}</strong>}
      </output>
    </>}
  </section>;
}

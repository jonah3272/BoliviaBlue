import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TAKENOS_REFERRAL_LINK } from '../config/referrals';
import { qrFunding } from '../data/qrFunding';
import { trackEvent } from '../utils/analytics';
import { FinancialOfferButton, InviteCode } from './FinancialOfferCard';

export function FundingChoices({ language, placement, initialSource = '' }) {
  const es = language === 'es';
  const guide = qrFunding(language);
  const [source, setSource] = useState(initialSource);
  const [copyState, setCopyState] = useState('');
  const route = guide.routes.find(r => r.id === source);
  const needsScan = route?.bank || source === 'balance';
  const currentCopy = useRef(0);
  const variant = 'funding_v2';
  const event = { language, placement, variant, intent: 'pay_qr' };

  function choose(id) {
    if (id === source) return;
    currentCopy.current++;
    setCopyState('');
    setSource(id);
    trackEvent('qr_route_selected', { ...event, funding_route: id });
  }

  async function copySteps() {
    const request = ++currentCopy.current;
    // Only public instructions. No user amounts, payment details or referral codes.
    const path = '/comparar-qr-tarjeta' + (es ? '' : '?lang=en') + '#pay-qr-' + route.id;
    const text = [guide.title, route.label, route.text, ...(needsScan ? guide.steps : []),
      'https://www.boliviablue.com' + path].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      if (request !== currentCopy.current) return;
      setCopyState('ok');
      trackEvent('qr_steps_copied', { ...event, funding_route: source });
    } catch {
      if (request === currentCopy.current) setCopyState('manual');
    }
  }

  return <div className="space-y-3 text-left text-sm text-gray-900 dark:text-gray-100">
    <fieldset>
      <legend className="mb-2 font-semibold">{guide.question}</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {guide.routes.map(r => <button type="button" key={r.id} aria-pressed={r.id === source}
          className={`min-h-11 min-w-0 rounded-lg border px-2 py-2 font-medium ${r.id === source ? 'bg-sky-800 text-white' : 'bg-white dark:bg-gray-800'}`}
          onClick={() => choose(r.id)}>{r.label}</button>)}
      </div>
    </fieldset>
    <p aria-live="polite">{route?.text || guide.intro}</p>
    {route?.bank && <aside className="google-anno-skip rounded-xl border border-sky-300 p-3 space-y-2">
      <p className="text-xs">{es
        ? 'Enlace de referido. Bolivia Blue puede recibir una recompensa por depósitos elegibles. Confirmá que tu cuenta admita este método y revisá los costos antes de enviar.'
        : 'Referral link. Bolivia Blue may earn a reward for eligible deposits. Check account eligibility and fees before sending money.'}</p>
      <FinancialOfferButton placement={placement} className="w-full" offer={{
        partner: 'takenos', id: 'takenos_qr_' + source, intent: event.intent, variant,
        href: TAKENOS_REFERRAL_LINK, cta: es ? 'Abrir o descargar Takenos' : 'Open or download Takenos',
      }}/>
      <details>
        <summary className="cursor-pointer py-3 font-medium">{es ? '¿Falta el código de invitación?' : 'Missing the invite code?'}</summary>
        <InviteCode language={language} placement={placement} partner="takenos"/>
      </details>
    </aside>}
    {needsScan && <div className="space-y-2">
      <h3 className="font-semibold">{es ? 'Con saldo en Takenos' : 'Once you have a Takenos balance'}</h3>
      <ol className="list-decimal pl-5 space-y-2">
        {guide.steps.map(step => <li key={step}>{step}</li>)}
      </ol>
      <p className="text-xs">{guide.note}</p>
    </div>}
    {route && <div>
      <button type="button" onClick={copySteps} className="min-h-11 underline font-medium">
        {es ? 'Copiar pasos para después' : 'Copy steps for later'}
      </button>
      <p role="status">{copyState === 'ok' ? (es ? 'Pasos copiados.' : 'Steps copied.')
        : copyState === 'manual' ? (es ? 'Seleccioná el texto y copialo.' : 'Select the text to copy it manually.') : ''}</p>
    </div>}
    <details>
      <summary className="cursor-pointer py-3">{es ? 'Fuentes y requisitos' : 'Sources and eligibility'}</summary>
      <nav className="flex flex-wrap gap-x-4 underline text-sky-800 dark:text-sky-200">
        {guide.sources.map(([label, href]) => <a className="py-3" href={href} key={href}>{label}</a>)}
      </nav>
    </details>
  </div>;
}

export default function QrFunding({ language }) {
  const { hash } = useLocation();
  const panel = useRef(null);
  const guide = qrFunding(language);
  const initialSource = guide.routes.find(r => hash === '#pay-qr-' + r.id)?.id;
  useEffect(() => {
    if (hash === '#comparador-qr-tarjeta') {
      document.getElementById('comparador-qr-tarjeta')?.scrollIntoView();
    } else if (hash === '#pay-qr' || initialSource) {
      panel.current.open = true;
      panel.current.scrollIntoView();
    }
  }, [hash, initialSource]);
  return <details id="pay-qr" ref={panel} className="scroll-mt-24 space-y-4 rounded-xl border border-sky-300 p-4"
    onToggle={e => {
      if (e.target === panel.current && panel.current.open) trackEvent('qr_guide_opened', {
        language, placement: 'qr_funding', funding_route: initialSource || 'choose',
      });
    }}>
    <summary className="cursor-pointer font-bold text-lg text-sky-800 dark:text-sky-200">{guide.title}</summary>
    <FundingChoices key={hash} language={language} placement="qr_funding" initialSource={initialSource}/>
  </details>;
}

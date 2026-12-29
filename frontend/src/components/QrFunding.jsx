import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { TAKENOS_REFERRAL_LINK } from '../config/referrals';
import { qrFunding } from '../data/qrFunding';
import { FinancialOfferButton, InviteCode } from './FinancialOfferCard';

export default function QrFunding({ language }) {
  const es = language === 'es';
  const guide = qrFunding(language);
  const { hash } = useLocation();
  const panel = useRef(null);
  const [source, setSource] = useState('');
  const route = guide.routes.find(r => r.id === source);
  useEffect(() => {
    if (hash === '#pay-qr') {
      panel.current.open = true;
      panel.current.scrollIntoView();
    }
  }, [hash]);

  return <details id="pay-qr" ref={panel} className="scroll-mt-24 space-y-4 rounded-xl border border-sky-300 p-4">
    <summary className="cursor-pointer font-bold text-lg text-sky-800 dark:text-sky-200">{guide.title}</summary>
    <p>{guide.intro}</p>
    <fieldset className="space-y-2">
      <legend className="font-semibold">{guide.question}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {guide.routes.map(r => <button type="button" key={r.id} aria-pressed={r.id === source}
          className={`min-h-11 rounded-lg border px-3 py-2 text-sm font-medium ${r.id === source ? 'bg-sky-800 text-white' : ''}`}
          onClick={() => setSource(r.id)}>{r.label}</button>)}
      </div>
    </fieldset>
    <p aria-live="polite">{route?.text}</p>
    {source !== 'card' && <ol className="list-decimal pl-5 space-y-2">
      {guide.steps.map(step => <li key={step}>{step}</li>)}
    </ol>}
    <p className="text-sm">{guide.note}</p>
    <nav aria-label="Takenos" className="flex flex-wrap gap-3 text-sm text-sky-800 dark:text-sky-200 underline">
      {guide.sources.map(([label, href]) => <a href={href} key={href} hrefLang="es">{label}</a>)}
    </nav>
    {(source === 'ach' || source === 'international') && <aside className="google-anno-skip space-y-2 border-t pt-3">
      <p className="text-sm">{es
        ? 'Enlace de referido. Bolivia Blue puede recibir una recompensa por depósitos elegibles. Comprobá los requisitos y costos antes de transferir.'
        : 'Referral link. Bolivia Blue may earn a reward on qualifying deposits. Check eligibility and costs before transferring.'}</p>
      <FinancialOfferButton placement="qr_funding" offer={{
        partner: 'takenos', id: 'takenos_qr_' + source, intent: 'pay_qr', variant: 'funding_v1',
        href: TAKENOS_REFERRAL_LINK, cta: es ? 'Abrir o descargar Takenos' : 'Open or download Takenos',
      }}/>
      <InviteCode language={language} placement="qr_funding" partner="takenos"/>
    </aside>}
  </details>;
}

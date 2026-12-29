import { lazy, Suspense, useState } from 'react';
import { localizedHref } from '../utils/pageLocale';
import { trackEvent } from '../utils/analytics';

// A cached tab may still reference a chunk from before a release.
function GuideLink({ language }) {
  return <a className="block py-3 underline" href={localizedHref('/comparar-qr-tarjeta#pay-qr', language)}>
    {language === 'es' ? 'Abrir la guía de pagos QR' : 'Open the QR payment guide'}
  </a>;
}
const FundingChoices = lazy(() => import('./QrFunding')
  .then(module => ({ default: module.FundingChoices }))
  .catch(() => ({ default: GuideLink })));

export function InlineFunding({ language, placement, initialSource }) {
  const es = language === 'es';
  return <div className="mt-3 space-y-2">
    <Suspense fallback={<p role="status">{es ? 'Cargando pasos…' : 'Loading steps…'}</p>}>
      <FundingChoices language={language} placement={placement} initialSource={initialSource}/>
    </Suspense>
    <a className="inline-flex items-center min-h-11 text-sm text-sky-800 dark:text-sky-200 underline"
      href={localizedHref('/comparar-qr-tarjeta#comparador-qr-tarjeta', language)}>
      {es ? 'Comparar el costo con tarjeta' : 'Compare the cost with a card'}
    </a>
  </div>;
}

export default function QrShortcut({ language, placement, initialSource }) {
  const es = language === 'es';
  const [open, setOpen] = useState(false);
  const euro = initialSource === 'sepa';
  return <section className="google-anno-skip rounded-xl border border-sky-300 p-3 text-left bg-sky-50 dark:bg-gray-900">
    <button type="button" aria-expanded={open}
      className="min-h-11 w-full flex items-center justify-between gap-2 text-left text-sm font-semibold text-sky-900 dark:text-sky-100"
      onClick={() => {
        if (!open) trackEvent('qr_guide_opened', { language, placement, funding_route: initialSource || 'choose' });
        setOpen(!open);
      }}>
      {euro
        ? (es ? 'Tengo euros en mi banco. ¿Cómo pago con QR en Bolivia?' : 'I have euros in my bank. How do I pay by QR in Bolivia?')
        : (es ? '¿Cómo pago con QR en Bolivia con dólares o euros?' : 'How do I pay by QR in Bolivia with dollars or euros?')}
      <span aria-hidden="true" className="text-xl">{open ? '−' : '+'}</span>
    </button>
    {open && <InlineFunding language={language} placement={placement} initialSource={initialSource}/>}
  </section>;
}

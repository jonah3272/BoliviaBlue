import { Link } from 'react-router-dom';
import { localizedHref, localizedLocation } from '../utils/pageLocale';
import { trackRelatedLinkClicked } from '../utils/analyticsEvents';

/** Offer the QR steps without requiring a valid rate or a P2P trade. */
export default function MobileMoneyActions({ language = 'es' }) {
  const es = language === 'es';
  const sellGuide = localizedLocation({
    pathname: '/comprar-dolares',
    search: '?intent=buy_usdt&operation=sell',
    hash: '#guia',
  }, language);
  const linkClass = 'inline-flex min-h-[44px] min-w-0 max-w-full items-center justify-center rounded px-1 text-xs font-medium text-sky-700 dark:text-sky-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500';

  return (
    <nav aria-label={es ? 'Pagos, venta y calculadora' : 'Payments, selling and calculator'} className="google-anno-skip flex w-full max-w-xs flex-wrap items-center justify-center gap-x-4 gap-y-1">
      <Link
        to={sellGuide}
        onClick={() => trackRelatedLinkClicked({
          language,
          destination: sellGuide,
          link_label: 'home_mobile_sell_usdt_guide',
          page_type: 'home',
        })}
        className={linkClass}
      >
        {es ? 'USDT → BOB: ver pasos' : 'USDT → BOB: see steps'}
      </Link>
      <Link to={localizedHref('/comparar-qr-tarjeta#pay-qr', language)} className={linkClass}>
        {es ? 'Pagar un QR con USD' : 'Pay a QR code with USD'}
      </Link>
      <Link to={localizedHref('/calculadora', language)} className={linkClass}>
        {es ? 'Calculadora' : 'Calculator'}
      </Link>
    </nav>
  );
}

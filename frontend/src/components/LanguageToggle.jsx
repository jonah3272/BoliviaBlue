import { useLocation } from 'react-router-dom';
import { useLanguage } from '../contexts/LanguageContext';
import { localizedLocation, normalizeLocalePath } from '../utils/pageLocale';

// Public pairs only. Never create translated URLs for individual news stories.
const bilingual = new Set([
  '/', '/noticias', '/bolivian-blue', '/dolar-blue-hoy', '/que-es-dolar-blue',
  '/comparacion', '/usdt-bolivia', '/binance-p2p-bolivia', '/bancos',
  '/prensa', '/calculadora', '/fuente-de-datos', '/datos-historicos',
]);

export default function LanguageToggle() {
  const { language = 'es', toggleLanguage } = useLanguage();
  const location = useLocation();
  const target = language === 'es' ? 'en' : 'es';
  const label = target === 'en' ? 'Switch to English' : 'Cambiar a español';
  const style = 'inline-flex items-center justify-center min-h-11 min-w-11 p-2 rounded-lg bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600 transition-colors text-sm font-medium';
  if (!bilingual.has(normalizeLocalePath(location.pathname))) {
    return <button type="button" className={style} title={label} aria-label={label} onClick={toggleLanguage}>
      {target.toUpperCase()}
    </button>;
  }
  return (
    <a href={localizedLocation(location, target)} hrefLang={target} lang={target}
      className={style} title={label} aria-label={label}
      onClick={event => {
        if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        toggleLanguage();
      }}>
      {target.toUpperCase()}
    </a>
  );
}

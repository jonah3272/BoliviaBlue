import QrShortcut from '../components/QrShortcut';
import { euroRateModel, euroExamples, euroSeed, bestEuroQuote, euroConversion, euroConversionTable, euroSearchMeta } from '../utils/euroRateModel.js';
import comparisonPaths from '../../../shared/bolivianoPaths.cjs';
import { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useRate } from '../contexts/RateContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PageMeta from '../components/PageMeta';
import Navigation from '../components/Navigation';
import CurrencyRateSnapshot from '../components/CurrencyRateSnapshot';
import { Link } from 'react-router-dom';
import { fetchBlueHistory } from '../utils/api';
import Breadcrumbs from '../components/Breadcrumbs';
import { useAdsenseReady } from '../hooks/useAdsenseReady';
import NewsletterSignup from '../components/NewsletterSignup';
import { travelGuidePath } from '../config/travelGuide';
import { localizedLocation } from '../utils/pageLocale';
import { FinancialOfferButton, InviteCode } from '../components/FinancialOfferCard';
import { getFinancialOffer, RECEIVE_PAYMENTS_INTENT } from '../config/referrals';
import { trackRelatedLinkClicked } from '../utils/analyticsEvents';


export function EuroNextSteps({ language = 'es' }) {
  const es = language === 'es';
  const guide = (intent) => localizedLocation({ pathname: '/comprar-dolares', search: `?intent=${intent}`, hash: '#guia' }, language);
  const choices = [
    { to: travelGuidePath(language), label: 'euro_next_travel', title: es ? 'Viajar a Bolivia' : 'Travel to Bolivia', description: es ? 'Efectivo, tarjetas y cajeros' : 'Cash, cards and ATMs' },
    { to: guide('receive_payments'), label: 'euro_next_receive_payments', title: es ? 'Cobrar del exterior' : 'Get paid from abroad', description: es ? 'Revisar cómo recibir un pago' : 'Review how to receive a payment' },
    { to: guide('buy_usdt'), label: 'euro_next_buy_usdt', title: es ? 'Comprar USDT con bolivianos' : 'Buy USDT with bolivianos', description: es ? 'Ver pasos, requisitos y costos' : 'See steps, requirements and costs' },
  ];

  return (
    <section data-euro-next-steps aria-labelledby="euro-next-step-heading" className="rounded-xl border border-blue-200 bg-white p-4 dark:border-blue-800 dark:bg-gray-800 sm:p-6">
      <h2 id="euro-next-step-heading" className="mb-3 text-xl font-semibold text-gray-900 dark:text-white">
        {es ? '¿Qué querés hacer ahora?' : 'What would you like to do next?'}
      </h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {choices.map(({ to, label, title, description }) => (
          <Link
            key={label}
            to={to}
            onClick={() => trackRelatedLinkClicked({ language, destination: to, link_label: label, page_type: 'euro' })}
            className="min-w-0 min-h-[72px] rounded-lg border border-gray-200 bg-blue-50/50 p-3 transition-colors hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 dark:border-gray-600 dark:bg-gray-900/40 dark:hover:bg-gray-700"
          >
            <span className="block font-semibold text-blue-700 dark:text-blue-300">{title}</span>
            <span className="mt-1 block text-sm leading-5 text-gray-600 dark:text-gray-300">{description}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

function EuroToBoliviano() {
  // Signal to AdSense that this page has sufficient content
  useAdsenseReady();
  
  const languageContext = useLanguage();
  const t = languageContext?.t || ((key) => key || '');

  const language = languageContext?.language || 'es';
  const { rateData: contextRate, isLoading: isRateLoading, error: rateCtxError } = useRate();
  const rateError = rateCtxError;
  const [convertEur, setConvertEur] = useState('100');
  const [direction, setDirection] = useState('buy');
  const [lastEuroQuote, setLastEuroQuote] = useState(() => euroSeed());
  const unavailable = Boolean(rateCtxError) || (!isRateLoading && !euroRateModel(contextRate).available);
  const currentRate = bestEuroQuote(contextRate, lastEuroQuote, unavailable);
  useEffect(() => {
    if (euroRateModel(contextRate).available) {
      setLastEuroQuote(previous => bestEuroQuote(contextRate, previous, unavailable));
    }
  }, [contextRate, unavailable]);
  const [weekHistory, setWeekHistory] = useState(null);

  const model = euroRateModel(currentRate);
  const examples = euroExamples(currentRate, model, language);
  const observedIso = model.observedAt;
  const lastUpdated = observedIso && !Number.isNaN(Date.parse(observedIso)) ? new Date(observedIso) : null;

  useEffect(() => {
    let cancelled = false;
    fetchBlueHistory('1W', 'EUR')
      .then((hist) => {
        if (cancelled || !hist?.points?.length) return;
        const vals = hist.points.map((p) => Number(p.buy)).filter((n) => Number.isFinite(n) && n >= 1);
        if (vals.length < 2) return;
        setWeekHistory({
          min: Math.min(...vals),
          max: Math.max(...vals),
          first: vals[0],
          last: vals[vals.length - 1],
          n: vals.length,
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const buy = model.available ? currentRate.buy_bob_per_eur : null;
  const sell = model.available ? currentRate.sell_bob_per_eur : null;
  const buyStr = Number.isFinite(buy) ? buy.toFixed(2) : null;
  const sellStr = Number.isFinite(sell) ? sell.toFixed(2) : null;
  const hundredStr = examples.length ? (sell * 100).toFixed(2) : null;

  const liveSeo = euroSearchMeta(currentRate, language);
  const conversion = euroConversion(currentRate, Number(convertEur), direction);
  const table = euroConversionTable(currentRate, language);

  const derivation = currentRate?.eur_derivation || 'usdt-cross';
  const derivationEs =
    derivation === 'spot-usdt'
      ? 'Se deriva como USDT/BOB (P2P) × EURUSDT (mercado spot). No hay un libro EUR/BOB de ventanilla.'
      : derivation === 'usdt-cross-last-valid'
        ? 'Se muestra la última lectura EUR válida (vía USDT). El horario es el de esa lectura, no el de ahora.'
        : 'Se deriva como USDT/BOB (P2P) ÷ USDT/EUR (P2P). No es una cotización de euros en efectivo observada directamente.';
  const derivationEn =
    derivation === 'spot-usdt'
      ? 'Derived as USDT/BOB (P2P) × EURUSDT (spot). There is no EUR/BOB cash-desk book.'
      : derivation === 'usdt-cross-last-valid'
        ? 'Last valid EUR reading (via USDT). The timestamp is that observation, not “now”.'
        : 'Derived as USDT/BOB (P2P) ÷ USDT/EUR (P2P). Not a directly observed cash euro quote.';

  const pageSchema = {
    '@context': 'https://schema.org', '@type': 'WebPage',
    name: liveSeo.title, description: liveSeo.description, inLanguage: language,
    url: 'https://www.boliviablue.com/euro-a-boliviano' + (language === 'en' ? '?lang=en' : ''),
    publisher: { '@type': 'Organization', name: 'Bolivia Blue' },
  };
  const euroFaqAnswers = examples.map(([name, text]) => ({
    '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text },
  }));

  const faqSchema = euroFaqAnswers.length
    ? { "@context": "https://schema.org", "@type": "FAQPage", "mainEntity": euroFaqAnswers }
    : null;

  return (
    <div className="min-h-screen bg-brand-bg dark:bg-gray-900 transition-colors">
      <PageMeta
        title={liveSeo.title}
        description={liveSeo.description}
        keywords={language === 'es'
          ? "euro blue bolivia, euro a boliviano blue, precio del euro mercado negro bolivia, euro paralelo bolivia, eur a bob, convertir euro a boliviano, cotización euro boliviano, binance p2p euro"
          : "euro blue bolivia, parallel euro bolivia, euro black market bolivia, eur to bob, convert euro to boliviano, euro boliviano exchange rate, binance p2p euro"}
        canonical="/euro-a-boliviano"
        structuredData={[pageSchema, faqSchema].filter(Boolean)}
      />
      
      <Header />
      <Navigation />

      <main className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-2 sm:py-6 md:py-8 space-y-2 sm:space-y-6 md:space-y-8">
        <Breadcrumbs
          items={language === 'es' 
            ? [
                { label: 'Inicio', path: '/' },
                { label: 'Euro a Boliviano', path: '/euro-a-boliviano' }
              ]
            : [
                { label: 'Home', path: '/' },
                { label: 'Euro to Boliviano', path: '/euro-a-boliviano' }
              ]}
        />

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2 text-center">
          {liveSeo.heading}
        </h1>
        <p className="text-center text-base sm:text-lg text-gray-600 dark:text-gray-400 mb-2 min-h-[1.75rem]">
          {lastUpdated
            ? (language === 'es'
              ? <>Lectura: <time dateTime={lastUpdated.toISOString()}>{lastUpdated.toLocaleString('es-BO', { timeZone: 'America/La_Paz', dateStyle: 'long', timeStyle: 'short' })}</time> (hora de Bolivia)</>
              : <>Reading: <time dateTime={lastUpdated.toISOString()}>{lastUpdated.toLocaleString('en-US', { timeZone: 'America/La_Paz', dateStyle: 'long', timeStyle: 'short' })}</time> (Bolivia time)</>)
            : '\u00a0'}
        </p>
        {model.stale && (
          <p className="text-center text-sm text-amber-700 dark:text-amber-300 mb-2">
            {language === 'es'
              ? 'Última lectura del euro disponible. Este dato está desactualizado.'
              : 'This euro reading is out of date.'}
          </p>
        )}
        <p className="text-center text-sm text-gray-600 dark:text-gray-400 max-w-xl mx-auto mb-3">
          {language === 'es' ? derivationEs : derivationEn}{' '}
          <Link to="/fuente-de-datos" className="text-blue-600 dark:text-blue-400 font-medium hover:underline">
            {language === 'es' ? 'Metodología' : 'Methodology'}
          </Link>
        </p>
        <div className="max-w-md mx-auto mb-4 rounded-xl border border-blue-200 dark:border-blue-800 bg-white/90 dark:bg-gray-800/90 p-3">
          <label htmlFor="euro-direction" className="block text-xs font-semibold text-gray-600 dark:text-gray-300 mb-1">
            {language === 'es' ? 'Convertir euros y bolivianos' : 'Convert euros and bolivianos'}
          </label>
          <select id="euro-direction" value={direction} onChange={e => setDirection(e.target.value)}
            className="w-full min-h-[44px] mb-2 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-2 text-sm">
            <option value="buy">{language === 'es' ? 'Comprar euros · costo en Bs' : 'Buy euros · cost in BOB'}</option>
            <option value="sell">{language === 'es' ? 'Vender euros · recibís Bs' : 'Sell euros · receive BOB'}</option>
            <option value="bob">{language === 'es' ? 'Tengo Bs · recibo euros' : 'Give BOB · receive euros'}</option>
          </select>
          <label htmlFor="euro-quick" className="sr-only">{direction === 'bob' ? 'BOB' : 'EUR'}</label>
          <div className="flex gap-2">
            <input
              id="euro-quick"
              type="number"
              min="0"
              inputMode="decimal"
              value={convertEur}
              onChange={(e) => setConvertEur(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-base tabular-nums min-h-[44px]"
            />
            <div className="flex items-center px-3 rounded-lg bg-blue-50 dark:bg-blue-950 text-sm font-mono font-semibold tabular-nums min-h-[44px] min-w-[7.5rem] justify-end">
              <output aria-live="polite">{conversion === null ? '—' : `${conversion.toFixed(2)} ${direction === 'bob' ? 'EUR' : 'Bs'}`}</output>
            </div>
          </div>
        </div>
        <div className="mx-auto mb-3 max-w-md">
          <QrShortcut language={language} placement="euro_qr" initialSource="sepa" />
        </div>
        <details className="google-anno-skip mx-auto mb-4 max-w-md rounded-xl border border-sky-200 p-3 text-left text-gray-900 dark:text-white" data-referral-task="euro">
          <summary className="min-h-11 py-2 cursor-pointer text-sm font-semibold">
            {language === 'es' ? '¿Te pagan en euros desde el exterior?' : 'Getting paid in euros from abroad?'}
          </summary>
          <p className="text-sm">{language === 'es'
            ? 'Si trabajás con clientes del exterior, revisá en Takenos si podés recibir EUR y cuánto cuesta retirar a Bolivia. La cotización de arriba no es una oferta de Takenos.'
            : 'If you work with overseas clients, check whether you can receive EUR in Takenos and what withdrawing in Bolivia costs. The rate above is not a Takenos quote.'}</p>
          <p className="my-2 text-xs">{language === 'es' ? 'Requiere verificación de identidad. Takenos no es un banco. Enlace de referido. Podemos recibir una recompensa.' : 'Identity verification required. Takenos is not a bank. Referral link. We may earn a reward.'}</p>
          <InviteCode partner="takenos" language={language} placement="euro_client_payment" />
          <FinancialOfferButton placement="euro_client_payment" offer={{...getFinancialOffer(language, RECEIVE_PAYMENTS_INTENT), variant: 'euro_payment_v1'}} />
        </details>
        <CurrencyRateSnapshot
          language={language}
          accent="blue"
          title={language === 'es'
            ? 'Euro a bolivianos'
            : 'Euro to bolivianos'}
          cards={[
            {
              topLabel: '1 EUR =',
              valueDisplay: buyStr,
              bottomLabel: language === 'es' ? 'Compra' : 'Buy',
              tone: 'buy',
            },
            {
              topLabel: '1 EUR =',
              valueDisplay: sellStr,
              bottomLabel: language === 'es' ? 'Venta' : 'Sell',
              tone: 'sell',
            },
            {
              topLabel: language === 'es' ? 'Vender 100 EUR' : 'Sell 100 EUR',
              valueDisplay: hundredStr,
              bottomLabel: language === 'es' ? 'Bs antes de comisiones' : 'BOB before fees',
              tone: 'tertiary',
            },
          ]}
          isLoading={isRateLoading}
          errorMessage={rateError
            ? (language === 'es' ? 'No se pudo cargar la cotización. Reintentando…' : 'Could not load the quote. Retrying…')
            : null}
          footnote={language === 'es'
            ? 'Compra: Bs para obtener 1 EUR vía USDT. Venta: Bs al vender 1 EUR. Referencia P2P, no ventanilla.'
            : 'Buy: Bs to obtain 1 EUR via USDT. Sell: Bs when selling 1 EUR. P2P reference, not a cash desk.'}
        />

        {table && <section data-euro-conversions className="mx-auto max-w-3xl text-left rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-3 sm:p-5 space-y-2 text-gray-800 dark:text-gray-100">
          <h2 className="font-semibold text-lg">{table.heading}</h2>
          <p className="text-sm">{table.note}</p>
          <table className="w-full text-sm tabular-nums text-right">
            <thead><tr>{table.columns.map((column, i) => <th key={column} scope="col" className={i === 0 ? 'text-left' : undefined}>{column}</th>)}</tr></thead>
            <tbody>{table.rows.map(([amount, cost, proceeds]) => <tr key={amount} className="border-t border-gray-200 dark:border-gray-700"><th scope="row" className="text-left py-2">{amount}</th><td>{cost}</td><td>{proceeds}</td></tr>)}</tbody>
          </table>
        </section>}

        <section className="mx-auto max-w-3xl rounded-xl border border-blue-100 bg-white p-5 dark:border-gray-700 dark:bg-gray-800 space-y-4 text-gray-800 dark:text-gray-100">
          {examples.map(([question, answer]) => (
            <div key={question}>
              <h2 className="text-lg font-semibold">{question}</h2>
              <p>{answer}</p>
            </div>
          ))}
          <a className="inline-block font-semibold text-blue-700 dark:text-blue-300 underline" href={comparisonPaths[language]}>
            {language === 'es' ? 'Bolivianos a dólares y euros' : 'Bolivianos to dollars and euros'}
          </a>
        </section>
        <EuroNextSteps language={language} />

        {/* Main Content */}
        <section className="rounded-xl bg-white p-5 dark:bg-gray-800 text-gray-800 dark:text-gray-100 space-y-3">
          <h2 className="text-xl font-semibold">
            {language === 'es' ? '¿Por qué cambia el precio del euro en Bolivia?' : 'Why does the euro rate change in Bolivia?'}
          </h2>
          <p>{language === 'es'
            ? 'El euro blue es una estimación. Puede cambiar aunque el dólar paralelo se mantenga estable, porque también depende de cuántos euros equivalen a un USDT. Los dos mercados pueden tener distinta liquidez. Las referencias de compra y venta pueden cruzarse y no son ofertas que puedas ejecutar.'
            : 'The parallel euro rate is an estimate. It can change even if the blue dollar holds steady because the number of euros per USDT can also change. Liquidity differs across markets, so the two reference prices may cross. Neither is an executable offer.'}</p>
          {weekHistory && <p>{language === 'es'
            ? `Última semana, según las lecturas disponibles de compra de euros en Bs, mínimo ${weekHistory.min.toFixed(2)} y máximo ${weekHistory.max.toFixed(2)} por EUR.`
            : `Over the last week, available euro purchase estimates ranged from ${weekHistory.min.toFixed(2)} to ${weekHistory.max.toFixed(2)} BOB per EUR.`}</p>}
          <h2 className="text-xl font-semibold">{language === 'es' ? '¿Cómo comparo una oferta en efectivo?' : 'How can I compare a cash offer?'}</h2>
          <p>{language === 'es'
            ? 'Preguntá cuántos bolivianos te entregarán después de todas las comisiones. Dividí ese monto por los euros que vas a entregar. Compará el resultado con la venta de referencia y con otras ofertas por el mismo monto.'
            : 'Ask for the final amount of bolivianos after all fees. Divide it by the euros you hand over. Compare that result with the sell reference and other offers for the same amount.'}</p>
        </section>

        <section className="mt-4">
          <NewsletterSignup source="euro-a-boliviano" compact />
        </section>

        {/* Related Links */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {language === 'es' ? 'Páginas Relacionadas' : 'Related Pages'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            <Link
              to="/calculadora"
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Calculadora' : 'Calculator'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Convierte EUR a BOB' : 'Convert EUR to BOB'}
              </div>
            </Link>
            <Link
              to="/real-a-boliviano"
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Real a Boliviano' : 'Real to Boliviano'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Tipo de cambio BRL/BOB' : 'BRL/BOB exchange rate'}
              </div>
            </Link>
            <Link
              to="/peso-a-boliviano"
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Peso a Boliviano' : 'Peso to Boliviano'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Tipo de cambio COP/BOB' : 'COP/BOB exchange rate'}
              </div>
            </Link>
            <Link
              to="/cuanto-esta-dolar-bolivia"
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Dólar en Bolivia' : 'Dollar in Bolivia'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Tipo de cambio USD/BOB' : 'USD/BOB exchange rate'}
              </div>
            </Link>
            <Link
              to="/binance-p2p-bolivia"
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                Binance P2P
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Cómo operar el paralelo' : 'How to trade the parallel rate'}
              </div>
            </Link>
            <Link
              to="/dolar-blue-hoy"
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Dólar blue hoy' : 'Blue dollar today'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Cotización USD paralelo' : 'USD parallel quote'}
              </div>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default EuroToBoliviano;

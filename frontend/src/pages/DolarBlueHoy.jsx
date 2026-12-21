import { localizedHref } from '../utils/pageLocale.js';
import HomeMarketSummary from '../components/HomeMarketSummary';
import DollarGuide from '../components/DollarGuide';
import { normalizeDollarRatePayload } from '../utils/dollarRateSearchCopy.js';
import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PageMeta from '../components/PageMeta';
import Navigation from '../components/Navigation';
import BlueRateCards from '../components/BlueRateCards';
import RateTrioStrip from '../components/RateTrioStrip';
import BinanceBanner from '../components/BinanceBanner';
import { Link } from 'react-router-dom';
import { useRate } from '../contexts/RateContext';
import DollarComparison from '../components/DollarComparison';
import SourceObservationPanel from '../components/SourceObservationPanel';
import { getWebPage, getBreadcrumbList, getOrganizationSchema, getWebSiteSchema } from '../utils/seoSchema';
import AiCitationBlock from '../components/AiCitationBlock';
import CiteShareBar from '../components/CiteShareBar';
import { buildLiveRateSeoMeta } from '../utils/seoRateMeta';
import { lazy, Suspense } from 'react';
const BlueChart = lazy(() => import('../components/BlueChart'));
import Breadcrumbs from '../components/Breadcrumbs';
import { useAdsenseReady } from '../hooks/useAdsenseReady';

function DolarBlueHoy() {
  // Signal to AdSense that this page has sufficient content
  useAdsenseReady();
  
  const languageContext = useLanguage();
  const t = languageContext?.t || ((key) => key || '');
  const language = languageContext?.language || 'es';
  const [showOfficial, setShowOfficial] = useState(false);
  const { rateData: currentRate, error, isLoading } = useRate();
  const liveSeo = buildLiveRateSeoMeta({
    ...normalizeDollarRatePayload(currentRate),
    language,
    page: 'dolar-blue-hoy',
  });

  const rateDateModified = liveSeo.observedAt ?? undefined;
  const webPageSchema = getWebPage({
    name: liveSeo.title,
    description: liveSeo.description,
    url: '/dolar-blue-hoy',
    dateModified: rateDateModified,
    inLanguage: language === 'es' ? 'es-BO' : 'en-US',
  });

  const breadcrumbSchema = getBreadcrumbList([
    { name: language === 'es' ? 'Inicio' : 'Home', url: '/' },
    { name: language === 'es' ? 'Dólar Blue Hoy' : 'Blue Dollar Today', url: '/dolar-blue-hoy' }
  ]);

  // This one answer is also rendered visibly. Legacy FAQ claims remain out of schema pending review.
  const brandSchemas = [getOrganizationSchema(language), getWebSiteSchema(language)]
    .map(({ description: _unverifiedDescription, ...schema }) => schema);
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: [{
      '@type': 'Question',
      name: language === 'es' ? '¿A cuánto está el dólar en Bolivia?' : 'How much is the dollar in Bolivia?',
      acceptedAnswer: { '@type': 'Answer', text: liveSeo.answer },
    }],
  };

  const today = new Date().toLocaleDateString(language === 'es' ? 'es-BO' : 'en-US', { 
    timeZone: 'America/La_Paz',
    weekday: 'long',
    year: 'numeric', 
    month: 'long', 
    day: 'numeric' 
  });


  return (
    <div className="min-h-screen bg-brand-bg dark:bg-gray-900 transition-colors">
      <PageMeta
        includeBrandSchema={false}
        title={liveSeo.title}
        description={liveSeo.description}
        canonical="/dolar-blue-hoy"
        structuredData={[...brandSchemas, webPageSchema, breadcrumbSchema, faqSchema]}
      />
      
      <Header />
      <Navigation />

      <main className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-2 sm:py-6 md:py-8 space-y-2 sm:space-y-6 md:space-y-8 pb-[max(5rem,calc(3.5rem+env(safe-area-inset-bottom)))] md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <Breadcrumbs
          items={language === 'es' 
            ? [
                { label: 'Inicio', path: '/' },
                { label: 'Dólar Blue Hoy', path: '/dolar-blue-hoy' }
              ]
            : [
                { label: 'Home', path: '/' },
                { label: 'Blue Dollar Today', path: '/dolar-blue-hoy' }
              ]}
        />

        <div className="text-center mb-4">
          <div className="text-sm text-gray-500 dark:text-gray-400 mb-2 hidden sm:block">
            {language === 'es' ? 'Hoy es' : 'Today is'} {today}
          </div>
          <h1 className="text-xl sm:text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2 leading-tight">
            {language === 'es' ? 'Gráfico del dólar blue en Bolivia y variación diaria' : 'Bolivia blue dollar chart and daily changes'}
          </h1>
          <p className="text-gray-700 dark:text-gray-300">
            {language === 'es' ? 'Compra' : 'Buy'} {liveSeo.buyStr || '—'} · {language === 'es' ? 'Venta' : 'Sell'} {liveSeo.sellStr || '—'} Bs/USDT
          </p>
          <p className="text-base sm:text-lg text-gray-600 dark:text-gray-400">
            {liveSeo.observation}
          </p>
        </div>

        <DollarComparison rate={currentRate} language={language} />
        <SourceObservationPanel homepage rate={currentRate} language={language} loading={isLoading} error={error} />
        {/* Rate Cards — first on mobile */}
        <section>
          <BlueRateCards showOfficial={showOfficial} setShowOfficial={setShowOfficial} showCrossSourceBadge={false} />
          <div className="mt-4">
            <RateTrioStrip
              buy={currentRate?.buy_bob_per_usd}
              sell={currentRate?.sell_bob_per_usd}
              officialBuy={currentRate?.official_buy ?? currentRate?.officialBuy}
              officialSell={currentRate?.official_sell ?? currentRate?.officialSell}
              officialMid={currentRate?.official_mid}
              officialObservation={currentRate?.official_observation}
              language={language}
              updatedAt={currentRate?.updated_at_iso}
            />
          </div>
          <AiCitationBlock
              answerOverride={liveSeo.answer}
              summaryLabel={language === 'es' ? 'Referencia P2P · Bolivia Blue' : 'P2P reference · Bolivia Blue'}
            language={language}
            buy={currentRate?.buy_bob_per_usd}
            sell={currentRate?.sell_bob_per_usd}
            updatedAt={currentRate?.updated_at_iso}
            sourcesUsed={currentRate?.sources_used}
            citePath="/dolar-blue-hoy"
            className="mt-4"
          />
          <CiteShareBar
            className="mt-3"
            language={language}
            liveLine={liveSeo.answer}
          />
        </section>

        <HomeMarketSummary language={language} />

        {/* Chart */}
        <section>
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-2">
            {language === 'es' ? (
              <>Evolución reciente del dólar blue. Para el histórico completo: <Link to={localizedHref('/datos-historicos', language)} className="text-blue-600 dark:text-blue-400 hover:underline">Datos históricos</Link>.</>
            ) : (
              <>Track changes in the blue dollar rate. For earlier quotes, see <Link to={localizedHref('/datos-historicos', language)} className="text-blue-600 dark:text-blue-400 hover:underline">Historical data</Link>.</>
            )}
          </p>
          <Suspense fallback={
            <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-8 animate-pulse">
              <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-1/4 mb-4"></div>
              <div className="h-64 bg-gray-200 dark:bg-gray-700 rounded"></div>
            </div>
          }>
            <BlueChart showOfficial={showOfficial} />
          </Suspense>
        </section>

        {/* Binance Banner */}
        <section>
          <BinanceBanner />
        </section>

        <DollarGuide page="dolar-blue-hoy" language={language} />

        {/* Related Links */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {language === 'es' ? 'Páginas Relacionadas' : 'Related Pages'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <Link
              to={localizedHref('/', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Dólar blue hoy en Bolivia' : 'Bolivia blue exchange rate today'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Compra, venta y dólar oficial' : 'Buy, sell and official rates'}
              </div>
            </Link>
            <Link
              to={localizedHref('/cuanto-esta-dolar-bolivia', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? '¿Cuánto Está el Dólar?' : 'How Much is the Dollar?'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Precio actual' : 'Current price'}
              </div>
            </Link>
            <Link
              to={localizedHref('/datos-historicos', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Datos históricos' : 'Historical data'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Archivo de cotizaciones' : 'Quote archive'}
              </div>
            </Link>
            <Link
              to={localizedHref('/calculadora', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Calculadora' : 'Calculator'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Convierte divisas' : 'Convert currencies'}
              </div>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default DolarBlueHoy;



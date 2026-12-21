import { localizedHref } from '../utils/pageLocale.js';
import { normalizeDollarRatePayload } from '../utils/dollarRateSearchCopy.js';
import OfferComparison from '../components/OfferComparison';
import DollarGuide from '../components/DollarGuide';
import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PageMeta from '../components/PageMeta';
import Navigation from '../components/Navigation';
import BlueRateCards from '../components/BlueRateCards';
import BinanceBanner from '../components/BinanceBanner';
import { Link } from 'react-router-dom';
import { useRate } from '../contexts/RateContext';
import DollarComparison from '../components/DollarComparison';
import SourceObservationPanel from '../components/SourceObservationPanel';
import { lazy, Suspense } from 'react';
const BlueChart = lazy(() => import('../components/BlueChart'));
import Breadcrumbs from '../components/Breadcrumbs';
import { useAdsenseReady } from '../hooks/useAdsenseReady';
import { buildLiveRateSeoMeta } from '../utils/seoRateMeta';

function CotizaDolarParalelo() {
  // Signal to AdSense that this page has sufficient content
  useAdsenseReady();
  
  const languageContext = useLanguage();
  const t = languageContext?.t || ((key) => key || '');
  const language = languageContext?.language || 'es';
  const [showOfficial, setShowOfficial] = useState(false);
  const { rateData: currentRate, error, isLoading } = useRate();
  const liveSeo = buildLiveRateSeoMeta({ ...normalizeDollarRatePayload(currentRate), language, page: 'cotiza' });

  return (
    <div className="min-h-screen bg-brand-bg dark:bg-gray-900 transition-colors">
      <PageMeta
        title={liveSeo.title}
        description={liveSeo.description}
        canonical="/cotiza-dolar-paralelo"
        includeBrandSchema={false}
      />
      
      <Header />
      <Navigation />

      <main className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-2 sm:py-6 md:py-8 space-y-2 sm:space-y-6 md:space-y-8">
        <Breadcrumbs
          items={language === 'es' 
            ? [
                { label: 'Inicio', path: '/' },
                { label: 'Cotiza el Dólar Paralelo', path: '/cotiza-dolar-paralelo' }
              ]
            : [
                { label: 'Home', path: '/' },
                { label: 'Quote Parallel Dollar', path: '/cotiza-dolar-paralelo' }
              ]}
        />

        <h1 className="text-2xl sm:text-4xl font-bold text-gray-900 dark:text-white text-center">
          {language === 'es' ? 'Cómo cotizar el dólar paralelo en Bolivia' : 'How to compare parallel dollar quotes in Bolivia'}
        </h1>
        <OfferComparison language={language} />
        <p className="max-w-3xl mx-auto text-gray-700 dark:text-gray-300">{liveSeo.answer}</p>
        <DollarComparison rate={currentRate} language={language} />
        <SourceObservationPanel homepage rate={currentRate} language={language} loading={isLoading} error={error} />
        <DollarGuide page="cotiza" language={language} />

        {/* Rate Cards */}
        <section>
          <BlueRateCards showOfficial={showOfficial} setShowOfficial={setShowOfficial} />
        </section>

        {/* Chart */}
        <section>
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

        {/* Related Links */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {language === 'es' ? 'Páginas Relacionadas' : 'Related Pages'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <Link
              to={localizedHref('/dolar-paralelo-bolivia-en-vivo', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Paralelo EN VIVO' : 'Parallel LIVE'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Monitor continuo' : 'Continuous monitor'}
              </div>
            </Link>
            <Link
              to={localizedHref('/dolar-blue-hoy', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Dólar blue hoy' : 'Blue dollar today'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Resumen del día' : 'Today’s snapshot'}
              </div>
            </Link>
            <Link
              to={localizedHref('/cuanto-esta-dolar-bolivia', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? '¿Cuánto está?' : 'How much is it?'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Conversiones rápidas' : 'Quick conversions'}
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
                {language === 'es' ? 'Convierte un monto' : 'Convert an amount'}
              </div>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default CotizaDolarParalelo;




import { localizedHref } from '../utils/pageLocale.js';
import { rateGuide } from '../data/rateGuides.js';
import { RateGuideIntro } from '../components/RateGuideIntro';
import { useState } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PageMeta from '../components/PageMeta';
import Navigation from '../components/Navigation';
import BlueRateCards from '../components/BlueRateCards';
import BinanceBanner from '../components/BinanceBanner';
import { Link } from 'react-router-dom';
import { getWebPage, getBreadcrumbList } from '../utils/seoSchema';
import { lazy, Suspense } from 'react';
const BlueChart = lazy(() => import('../components/BlueChart'));
import Breadcrumbs from '../components/Breadcrumbs';
import { useAdsenseReady } from '../hooks/useAdsenseReady';

function QueEsDolarBlue() {
  // Signal to AdSense that this page has sufficient content
  useAdsenseReady();
  
  const languageContext = useLanguage();
  const t = languageContext?.t || ((key) => key || '');
  const language = languageContext?.language || 'es';
  const guide = rateGuide('/que-es-dolar-blue', language);
  const [showOfficial, setShowOfficial] = useState(false);
  const articleSchema = {
    "@context": "https://schema.org",
    "@type": "Article",
    "headline": guide.heading,
    "description": guide.description,
    "author": { "@type": "Organization", "name": "Bolivia Blue" },
    "publisher": { "@type": "Organization", "name": "Bolivia Blue", "logo": { "@type": "ImageObject", "url": "https://www.boliviablue.com/favicon.svg" } },
  };

  const webPageSchema = getWebPage({
    name: guide.title,
    description: guide.description,
    url: '/que-es-dolar-blue',
    inLanguage: language === 'es' ? 'es-BO' : 'en-US'
  });

  const breadcrumbSchema = getBreadcrumbList([
    { name: language === 'es' ? 'Inicio' : 'Home', url: '/' },
    { name: language === 'es' ? '¿Qué es el Dólar Blue?' : 'What is the Blue Dollar?', url: '/que-es-dolar-blue' }
  ]);


  return (
    <div className="min-h-screen bg-brand-bg dark:bg-gray-900 transition-colors">
      <PageMeta
        title={guide.title}
        description={guide.description}
        canonical="/que-es-dolar-blue"
        structuredData={[webPageSchema, breadcrumbSchema, articleSchema]}
      />
      
      <Header />
      <Navigation />

      <main className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-2 sm:py-6 md:py-8 space-y-2 sm:space-y-6 md:space-y-8">
        <Breadcrumbs
          items={language === 'es' 
            ? [
                { label: 'Inicio', path: '/' },
                { label: '¿Qué es el Dólar Blue?', path: '/que-es-dolar-blue' }
              ]
            : [
                { label: 'Home', path: '/' },
                { label: 'What is the Blue Dollar?', path: '/que-es-dolar-blue' }
              ]}
        />

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2 text-center">{guide.heading}</h1>
        <RateGuideIntro guide={guide} />

        {/* Rate Cards */}
        <section>
          <BlueRateCards showOfficial={showOfficial} setShowOfficial={setShowOfficial} />
        </section>

        {/* Main Content */}
        <section className="bg-white dark:bg-gray-800 rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-8 md:p-10">
          <div className="max-w-4xl mx-auto">
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                {language === 'es' 
                  ? '¿Cómo Funciona el Dólar Blue?'
                  : 'How Does the Blue Dollar Work?'}
              </h2>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                {language === 'es'
                  ? <>El dólar blue funciona a través del <strong>mercado paralelo</strong>, donde las personas intercambian dólares fuera del sistema bancario oficial. La cotización se determina por la <strong>oferta y demanda real</strong> del mercado. La referencia oficial publicada por el BCB y las cotizaciones P2P pueden variar y miden mercados distintos.</>
                  : <>The blue dollar works through the <strong>parallel market</strong>, where people exchange dollars outside the official banking system. The quote is determined by real <strong>market supply and demand</strong>. The official reference published by the BCB and P2P quotes can change and measure different markets.</>}
              </p>

              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                {language === 'es' 
                  ? 'Diferencia entre Dólar Blue y Dólar Oficial'
                  : 'Difference between Blue Dollar and Official Dollar'}
              </h2>
              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 sm:p-6 mb-6 border border-blue-200 dark:border-blue-800">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-blue-200 dark:border-blue-700">
                      <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-white">
                        {language === 'es' ? 'Característica' : 'Feature'}
                      </th>
                      <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-white">
                        {language === 'es' ? 'Dólar Oficial' : 'Official Dollar'}
                      </th>
                      <th className="text-left py-2 px-4 font-semibold text-gray-900 dark:text-white">
                        {language === 'es' ? 'Dólar Blue' : 'Blue Dollar'}
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr className="border-b border-blue-100 dark:border-blue-800">
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Establecido por' : 'Set by'}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Banco Central de Bolivia' : 'Central Bank of Bolivia'}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Mercado paralelo' : 'Parallel market'}
                      </td>
                    </tr>
                    <tr className="border-b border-blue-100 dark:border-blue-800">
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Variación' : 'Variation'}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Puede variar' : 'Can vary'}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Constante' : 'Constant'}
                      </td>
                    </tr>
                    <tr className="border-b border-blue-100 dark:border-blue-800">
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Precio' : 'Price'}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Referencia publicada por BCB' : 'BCB published reference'}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Referencia P2P USDT/BOB' : 'P2P USDT/BOB reference'}
                      </td>
                    </tr>
                    <tr>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Accesibilidad' : 'Accessibility'}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Restricciones' : 'Restrictions'}
                      </td>
                      <td className="py-2 px-4 text-gray-700 dark:text-gray-300">
                        {language === 'es' ? 'Depende del proveedor' : 'Depends on provider'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                {language === 'es' 
                  ? '¿Por qué Existe el Dólar Blue?'
                  : 'Why Does the Blue Dollar Exist?'}
              </h2>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                {language === 'es'
                  ? <>El dólar blue existe porque hay <strong>restricciones en el acceso al dólar oficial</strong> en Bolivia. Cuando hay limitaciones para obtener dólares a través del sistema bancario oficial, las personas recurren al mercado paralelo, donde el precio se determina por la oferta y demanda real. Esto crea el mercado del dólar blue.</>
                  : <>The blue dollar exists because there are <strong>restrictions on access to the official dollar</strong> in Bolivia. When there are limitations to obtain dollars through the official banking system, people turn to the parallel market, where the price is determined by real supply and demand. This creates the blue dollar market.</>}
              </p>

              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                {language === 'es' 
                  ? '¿Por qué es Importante Conocer el Dólar Blue?'
                  : 'Why is it Important to Know the Blue Dollar?'}
              </h2>
              <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-3 mb-6">
                {language === 'es' ? (
                  <>
                    <li>La referencia de Bolivia Blue usa cotizaciones <strong>P2P USDT/BOB</strong></li>
                    <li>Millones de bolivianos lo usan para <strong>transacciones diarias</strong></li>
                    <li>Te ayuda a tomar <strong>mejores decisiones financieras</strong></li>
                    <li>Puede diferir de la referencia oficial; la brecha cambia con el tiempo</li>
                    <li>Es crucial para <strong>importadores, exportadores y personas que reciben remesas</strong></li>
                  </>
                ) : (
                  <>
                    <li>Bolivia Blue’s reference uses <strong>P2P USDT/BOB</strong> quotes</li>
                    <li>Millions of Bolivians use it for <strong>daily transactions</strong></li>
                    <li>Helps you make <strong>better financial decisions</strong></li>
                    <li>Can differ from the official reference; the gap changes over time</li>
                    <li>Is crucial for <strong>importers, exporters and people receiving remittances</strong></li>
                  </>
                )}
              </ul>

              <h2 className="text-xl sm:text-2xl font-semibold text-gray-900 dark:text-white mt-8 mb-4">
                {language === 'es' ? 'Dólar Blue en Otros Países' : 'Blue Dollar in Other Countries'}
              </h2>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                {language === 'es'
                  ? <>El <strong>dólar blue</strong> existe en varios países de Latinoamérica donde hay restricciones al dólar oficial. En <strong>Argentina</strong> es muy conocido y su cotización marca el ritmo del mercado paralelo. En <strong>Venezuela</strong> el dólar paralelo también es referencia. En <strong>Bolivia</strong>, esta plataforma publica una referencia basada en cotizaciones P2P de USDT/BOB. Las fuentes disponibles pueden cambiar; consultá la hora de lectura y la <Link to={localizedHref('/fuente-de-datos', language)} className="text-blue-600 dark:text-blue-400 hover:underline">metodología</Link>.</>
                  : <>The <strong>blue dollar</strong> exists in several Latin American countries with restrictions on the official dollar. In <strong>Argentina</strong> it is well known and its quote sets the pace for the parallel market. In <strong>Venezuela</strong> the parallel dollar is also a reference. In <strong>Bolivia</strong>, this platform publishes a reference based on P2P USDT/BOB quotes. Available sources can change; check the observation time and <Link to="/fuente-de-datos?lang=en" className="text-blue-600 dark:text-blue-400 hover:underline">methodology</Link>.</>}
              </p>
              <p className="text-gray-700 dark:text-gray-300 mb-6">
                {language === 'es'
                  ? <>Consulta la cotización del dólar blue en Bolivia en vivo: <Link to={localizedHref('/dolar-blue-hoy', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Dólar blue hoy</Link> y <Link to={localizedHref('/', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">página principal</Link>.</>
                  : <>Check the blue dollar quote in Bolivia live: <Link to={localizedHref('/dolar-blue-hoy', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Blue dollar today</Link> and <Link to={localizedHref('/', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">homepage</Link>.</>}
              </p>

              <div className="bg-green-50 dark:bg-green-900/20 rounded-lg p-4 sm:p-6 mt-6 border border-green-200 dark:border-green-800">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  {language === 'es' ? '💡 Cómo Usar Esta Información' : '💡 How to Use This Information'}
                </h4>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
                  {language === 'es'
                    ? <>Ahora que sabes qué es el dólar blue, puedes:</>
                    : <>Now that you know what the blue dollar is, you can:</>}
                </p>
                <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 space-y-2">
                  {language === 'es' ? (
                    <>
                      <li><Link to={localizedHref('/calculadora', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Usar nuestra calculadora</Link> para convertir divisas</li>
                      <li><Link to={localizedHref('/comprar-dolares', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Aprender cómo comprar dólares</Link> de forma segura</li>
                      <li><Link to={localizedHref('/dolar-blue-hoy', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Consultar el dólar blue hoy</Link> y revisar la hora de lectura</li>
                      <li><Link to={localizedHref('/datos-historicos', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Ver datos históricos</Link> del dólar blue</li>
                    </>
                  ) : (
                    <>
                      <li><Link to={localizedHref('/calculadora', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Use our calculator</Link> to convert currencies</li>
                      <li><Link to={localizedHref('/comprar-dolares', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Learn how to buy dollars</Link> safely</li>
                      <li><Link to={localizedHref('/dolar-blue-hoy', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Check the blue dollar today</Link> and check the observation time</li>
                      <li><Link to={localizedHref('/datos-historicos', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">View historical data</Link> of the blue dollar</li>
                    </>
                  )}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Related Links */}
        <section className="bg-gray-50 dark:bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-6">
          <h2 className="text-xl sm:text-2xl font-bold text-gray-900 dark:text-white mb-4">
            {language === 'es' ? 'Páginas Relacionadas' : 'Related Pages'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
            <Link
              to={localizedHref('/dolar-blue-hoy', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Dólar blue hoy' : 'Blue dollar today'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Cotización actual' : 'Current quote'}
              </div>
            </Link>
            <Link
              to={localizedHref('/cuanto-esta-dolar-bolivia', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? '¿Cuánto está el dólar?' : 'How much is the dollar?'}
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
              to={localizedHref('/comprar-dolares', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Comprar dólares' : 'Buy dollars'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Guía' : 'Guide'}
              </div>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default QueEsDolarBlue;



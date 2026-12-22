import { localizedHref } from '../utils/pageLocale.js';
import { rateGuide } from '../data/rateGuides.js';
import { RateGuideIntro } from '../components/RateGuideIntro';
import { useState, useEffect } from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PageMeta from '../components/PageMeta';
import Navigation from '../components/Navigation';
import BlueRateCards from '../components/BlueRateCards';
import BinanceBanner from '../components/BinanceBanner';
import CurrencyRateSnapshot from '../components/CurrencyRateSnapshot';
import { Link } from 'react-router-dom';
import { fetchBlueRate } from '../utils/api';
import { liveBobParts } from '../utils/seoRateMeta';
import Breadcrumbs from '../components/Breadcrumbs';
import { useAdsenseReady } from '../hooks/useAdsenseReady';

function UsdtBolivia() {
  // Signal to AdSense that this page has sufficient content
  useAdsenseReady();
  
  const languageContext = useLanguage();
  const t = languageContext?.t || ((key) => key || '');

  const language = languageContext?.language || 'es';
  const guide = rateGuide('/usdt-bolivia', language);
  const [showOfficial, setShowOfficial] = useState(false);
  const [currentRate, setCurrentRate] = useState(null);
  const [isRateLoading, setIsRateLoading] = useState(true);
  const [rateError, setRateError] = useState(null);
  const live = liveBobParts(currentRate);

  useEffect(() => {
    const loadRate = async () => {
      try {
        const data = await fetchBlueRate();
        setCurrentRate(data);
        setRateError(null);
      } catch (err) {
        console.error('Error loading rate:', err);
        setRateError(err?.message || 'rate_error');
      } finally {
        setIsRateLoading(false);
      }
    };
    loadRate();
    const interval = setInterval(loadRate, 15 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  const buy = currentRate?.buy_bob_per_usd ?? currentRate?.buy;
  const buyStr = Number.isFinite(buy) ? Number(buy).toFixed(2) : null;
  const tenStr = Number.isFinite(buy) ? (Number(buy) * 10).toFixed(2) : null;
  const hundredStr = Number.isFinite(buy) ? (Number(buy) * 100).toFixed(2) : null;

  const pageSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: guide.heading,
    description: guide.description,
    url: 'https://www.boliviablue.com' + guide.path,
    inLanguage: language === 'es' ? 'es-BO' : 'en-US',
  };

  return (
    <div className="min-h-screen bg-brand-bg dark:bg-gray-900 transition-colors">
      <PageMeta
        title={guide.title}
        description={guide.description}
        keywords={language === 'es'
          ? "usdt bolivia, usdt a bob, usdt bolivianos, convertir usdt a bob, comprar usdt bolivia, vender usdt bolivia, usdt tipo cambio, tether bolivia, usdt binance bolivia"
          : "usdt bolivia, usdt to bob, usdt bolivianos, convert usdt to bob, buy usdt bolivia, sell usdt bolivia, usdt exchange rate, tether bolivia, usdt binance bolivia"}
        canonical="/usdt-bolivia"
        structuredData={pageSchema}
      />
      
      <Header />
      <Navigation />

      <main className="max-w-7xl mx-auto px-2 sm:px-4 md:px-6 lg:px-8 py-2 sm:py-6 md:py-8 space-y-2 sm:space-y-6 md:space-y-8">
        <Breadcrumbs
          items={language === 'es' 
            ? [
                { label: 'Inicio', path: '/' },
                { label: 'USDT en Bolivia', path: '/usdt-bolivia' }
              ]
            : [
                { label: 'Home', path: '/' },
                { label: 'USDT in Bolivia', path: '/usdt-bolivia' }
              ]}
        />

        <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold text-gray-900 dark:text-white mb-1 sm:mb-2 text-center">
          {guide.heading}
        </h1>
        <RateGuideIntro guide={guide} />

        {/* Rate Cards — BlueRateCards already reserves skeleton height */}
        <section>
          <BlueRateCards showOfficial={showOfficial} setShowOfficial={setShowOfficial} />
        </section>

        <CurrencyRateSnapshot
          language={language}
          accent="purple"
          title={language === 'es' ? 'Costo de comprar USDT en bolivianos' : 'Cost to buy USDT in bolivianos'}
          cards={[
            { topLabel: '1 USDT =', valueDisplay: buyStr, tone: 'buy' },
            { topLabel: '10 USDT =', valueDisplay: tenStr, tone: 'sell' },
            { topLabel: '100 USDT =', valueDisplay: hundredStr, tone: 'tertiary' },
          ]}
          isLoading={isRateLoading}
          errorMessage={rateError
            ? (language === 'es' ? 'No se pudo cargar la cotización. Reintentando…' : 'Could not load the quote. Retrying…')
            : null}
          footnote={language === 'es'
            ? 'Tipo de cambio actualizado cada 15 minutos'
            : 'Exchange rate updated every 15 minutes'}
        />

        {/* Binance Banner */}
        <section className="min-h-[12rem] sm:min-h-[11rem]">
          <BinanceBanner />
        </section>

        {/* Main Content */}
        <section className="bg-white dark:bg-gray-800 rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-8 md:p-10">
          <div className="max-w-4xl mx-auto">
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <h2 className="text-xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-4">
                {language === 'es' 
                  ? '¿Qué es USDT en Bolivia?'
                  : 'What is USDT in Bolivia?'}
              </h2>
              
              <p className="text-gray-700 dark:text-gray-300 mb-6">
                {language === 'es' 
                  ? <>USDT (Tether) es una <strong>criptomoneda estable</strong> (stablecoin) que está vinculada al dólar estadounidense. En Bolivia, <strong>USDT</strong> se usa comúnmente para intercambiar por <strong>bolivianos (BOB)</strong> a través de plataformas P2P como Binance. 1 USDT = 1 USD aproximadamente, lo que lo convierte en una forma digital de dólares.</>
                  : <>USDT (Tether) is a <strong>stable cryptocurrency</strong> (stablecoin) that is pegged to the US dollar. In Bolivia, <strong>USDT</strong> is commonly used to exchange for <strong>bolivianos (BOB)</strong> through P2P platforms like Binance. 1 USDT = 1 USD approximately, making it a digital form of dollars.</>}
              </p>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                {language === 'es' 
                  ? '¿Cómo Convertir USDT a BOB en Bolivia?'
                  : 'How to Convert USDT to BOB in Bolivia?'}
              </h3>
              <ol className="list-decimal list-inside text-gray-700 dark:text-gray-300 space-y-3 mb-6">
                {language === 'es' ? (
                  <>
                    <li><strong>Usa Binance P2P:</strong> Ve a la sección P2P en Binance y selecciona el par USDT/BOB</li>
                    <li><strong>Elige una oferta:</strong> Selecciona una oferta de venta de USDT que acepte tu método de pago preferido</li>
                    <li><strong>Inicia la transacción:</strong> Sigue las instrucciones de Binance P2P para iniciar la venta</li>
                    <li><strong>Recibe el pago:</strong> Una vez que el comprador confirme el pago, recibirás los BOB en tu cuenta bancaria</li>
                    <li><strong>Confirma:</strong> Confirma la recepción del pago en Binance para completar la transacción</li>
                  </>
                ) : (
                  <>
                    <li><strong>Use Binance P2P:</strong> Go to the P2P section in Binance and select the USDT/BOB pair</li>
                    <li><strong>Choose an offer:</strong> Select a USDT sell offer that accepts your preferred payment method</li>
                    <li><strong>Start transaction:</strong> Follow Binance P2P instructions to start the sale</li>
                    <li><strong>Receive payment:</strong> Once the buyer confirms payment, you'll receive BOB in your bank account</li>
                    <li><strong>Confirm:</strong> Confirm receipt of payment in Binance to complete the transaction</li>
                  </>
                )}
              </ol>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                {language === 'es' 
                  ? 'Tipo de Cambio USDT a BOB'
                  : 'USDT to BOB Exchange Rate'}
              </h3>
              <p className="text-gray-700 dark:text-gray-300 mb-4">
                {language === 'es'
                  ? <>El tipo de cambio de <strong>USDT a BOB</strong> varía según el mercado{live.buyStr ? <>; la referencia hoy es {live.buyStr} BOB por USDT</> : null}. Este valor refleja el <strong>dólar blue</strong> en Bolivia y se actualiza cada 15 minutos en nuestra plataforma utilizando datos de Binance P2P.</>
                  : <>The <strong>USDT to BOB</strong> exchange rate varies according to the market{live.buyStr ? <>; today’s reference is {live.buyStr} BOB per USDT</> : null}. This value reflects the <strong>blue dollar</strong> in Bolivia and is updated every 15 minutes on our platform using Binance P2P data.</>}
              </p>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                {language === 'es' 
                  ? '¿Dónde Comprar y Vender USDT en Bolivia?'
                  : 'Where to Buy and Sell USDT in Bolivia?'}
              </h3>
              <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 mb-6">
                {language === 'es' ? (
                  <>
                    <li><strong>Binance P2P</strong> - Ofertas de compra y venta de USDT en bolivianos</li>
                    <li><strong>Otras plataformas P2P</strong> - Los montos mínimos y los métodos de pago pueden variar</li>
                    <li><strong>Particulares</strong> - Algunas personas intercambian USDT directamente, pero es menos seguro</li>
                  </>
                ) : (
                  <>
                    <li><strong>Binance P2P</strong> - Offers to buy and sell USDT in bolivianos</li>
                    <li><strong>Other P2P platforms</strong> - Minimum amounts and payment methods can vary</li>
                    <li><strong>Individuals</strong> - Some people exchange USDT directly, but it\'s less safe</li>
                  </>
                )}
              </ul>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                {language === 'es' 
                  ? 'Ventajas de Usar USDT en Bolivia'
                  : 'Advantages of Using USDT in Bolivia'}
              </h3>
              <p className="text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
                {language === 'es'
                  ? 'USDT ofrece varias ventajas para los usuarios en Bolivia:'
                  : 'USDT offers several advantages for users in Bolivia:'}
              </p>
              <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 mb-4">
                {language === 'es' ? (
                  <>
                    <li><strong>Estabilidad:</strong> USDT está vinculado al dólar, manteniendo un valor estable</li>
                    <li><strong>Rapidez:</strong> Las transacciones de USDT son rápidas, generalmente completándose en minutos</li>
                    <li><strong>Accesibilidad:</strong> Puedes comprar y vender USDT 24/7 a través de plataformas P2P</li>
                    <li><strong>Transparencia:</strong> Todas las transacciones están registradas en la blockchain</li>
                    <li><strong>Sin intermediarios bancarios:</strong> No necesitas pasar por el sistema bancario tradicional</li>
                    <li><strong>Bajos costos:</strong> Las comisiones suelen ser menores que en casas de cambio tradicionales</li>
                    <li><strong>Seguridad:</strong> Las plataformas P2P como Binance ofrecen protección contra estafas</li>
                  </>
                ) : (
                  <>
                    <li><strong>Stability:</strong> USDT is pegged to the dollar, maintaining a stable value</li>
                    <li><strong>Speed:</strong> USDT transactions are fast, generally completing in minutes</li>
                    <li><strong>Accessibility:</strong> You can buy and sell USDT 24/7 through P2P platforms</li>
                    <li><strong>Transparency:</strong> All transactions are recorded on the blockchain</li>
                    <li><strong>No banking intermediaries:</strong> You don\'t need to go through the traditional banking system</li>
                    <li><strong>Low costs:</strong> Fees are usually lower than traditional exchange houses</li>
                    <li><strong>Security:</strong> P2P platforms like Binance offer protection against scams</li>
                  </>
                )}
              </ul>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                {language === 'es' 
                  ? 'Cómo Calcular Conversiones USDT a BOB'
                  : 'How to Calculate USDT to BOB Conversions'}
              </h3>
              <p className="text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
                {language === 'es'
                  ? 'Para calcular cuántos bolivianos recibirás por tus USDT, simplemente multiplica la cantidad de USDT por el tipo de cambio actual. Por ejemplo:'
                  : 'To calculate how many bolivianos you will receive for your USDT, simply multiply the amount of USDT by the current exchange rate. For example:'}
              </p>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 mb-4">
                <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                  {live.buyStr ? (
                    <>
                      <li>
                        {language === 'es'
                          ? `Si el tipo de cambio es ${live.buyStr} BOB por USDT:`
                          : `If the exchange rate is ${live.buyStr} BOB per USDT:`}
                      </li>
                      {[10, 50, 100, 1000].map((n) => (
                        <li className="ml-4" key={n}>
                          • {n} USDT = {live.times(n)} BOB
                        </li>
                      ))}
                    </>
                  ) : (
                    <li>
                      {language === 'es'
                        ? 'Cuando cargue la cotización en vivo, acá aparecen las conversiones de 10, 50, 100 y 1000 USDT.'
                        : 'When the live rate loads, conversions for 10, 50, 100 and 1000 USDT appear here.'}
                    </li>
                  )}
                </ul>
              </div>

              <h3 className="text-xl font-semibold text-gray-900 dark:text-white mt-6 mb-3">
                {language === 'es' 
                  ? 'Riesgos y Consideraciones al Usar USDT'
                  : 'Risks and Considerations When Using USDT'}
              </h3>
              <p className="text-gray-700 dark:text-gray-300 mb-4 leading-relaxed">
                {language === 'es'
                  ? 'Aunque USDT es una herramienta útil, es importante considerar estos aspectos:'
                  : 'Although USDT is a useful tool, it\'s important to consider these aspects:'}
              </p>
              <ul className="list-disc list-inside text-gray-700 dark:text-gray-300 space-y-2 mb-4">
                {language === 'es' ? (
                  <>
                    <li><strong>Volatilidad del tipo de cambio:</strong> El tipo de cambio USDT/BOB puede variar durante el día</li>
                    <li><strong>Riesgo de estafa:</strong> Siempre usa plataformas verificadas como Binance P2P</li>
                    <li><strong>Regulación:</strong> Las criptomonedas en Bolivia pueden tener consideraciones regulatorias</li>
                    <li><strong>Comisiones:</strong> Algunas plataformas cobran comisiones, verifica antes de transaccionar</li>
                    <li><strong>Límites de transacción:</strong> Algunos vendedores tienen límites mínimos y máximos</li>
                    <li><strong>Tiempo de transacción:</strong> Aunque generalmente rápido, puede haber demoras según el método de pago</li>
                  </>
                ) : (
                  <>
                    <li><strong>Exchange rate volatility:</strong> The USDT/BOB exchange rate can vary during the day</li>
                    <li><strong>Scam risk:</strong> Always use verified platforms like Binance P2P</li>
                    <li><strong>Regulation:</strong> Cryptocurrencies in Bolivia may have regulatory considerations</li>
                    <li><strong>Fees:</strong> Some platforms charge fees, verify before transacting</li>
                    <li><strong>Transaction limits:</strong> Some sellers have minimum and maximum limits</li>
                    <li><strong>Transaction time:</strong> Although generally fast, there may be delays depending on payment method</li>
                  </>
                )}
              </ul>

              <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg p-4 sm:p-6 mt-6 border border-blue-200 dark:border-blue-800">
                <h4 className="font-semibold text-gray-900 dark:text-white mb-2">
                  {language === 'es' ? '💡 Información Importante' : '💡 Important Information'}
                </h4>
                <p className="text-sm text-gray-700 dark:text-gray-300 mb-3 leading-relaxed">
                  {language === 'es'
                    ? <>El tipo de cambio <strong>USDT a BOB</strong> se actualiza cada 15 minutos. Esta cotización es solo informativa y puede variar según la plataforma y el método de pago. Siempre verifica la cotización antes de realizar transacciones. Para más información, consulta nuestra <Link to={localizedHref('/binance-p2p-bolivia', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">guía completa de Binance P2P en Bolivia</Link>.</>
                    : <>The <strong>USDT to BOB</strong> exchange rate is updated every 15 minutes. This quote is for informational purposes only and may vary by platform and payment method. Always verify the quote before making transactions. For more information, check our <Link to={localizedHref('/binance-p2p-bolivia', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">complete guide to Binance P2P in Bolivia</Link>.</>}
                </p>
                <ul className="list-disc list-inside text-sm text-gray-700 dark:text-gray-300 space-y-2">
                  {language === 'es' ? (
                    <>
                      <li><Link to={localizedHref('/binance-p2p-bolivia', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Guía completa: Binance P2P en Bolivia</Link></li>
                      <li><Link to={localizedHref('/calculadora', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Calculadora de divisas</Link> para convertir USDT a BOB</li>
                      <li><Link to={localizedHref('/comprar-dolares', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Cómo comprar dólares</Link> usando USDT</li>
                    </>
                  ) : (
                    <>
                      <li><Link to={localizedHref('/binance-p2p-bolivia', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Complete guide: Binance P2P in Bolivia</Link></li>
                      <li><Link to={localizedHref('/calculadora', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">Currency calculator</Link> to convert USDT to BOB</li>
                      <li><Link to={localizedHref('/comprar-dolares', language)} className="text-blue-600 dark:text-blue-400 hover:underline font-medium">How to buy dollars</Link> using USDT</li>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-4">
            <Link
              to={localizedHref('/binance-p2p-bolivia', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Binance P2P Bolivia' : 'Binance P2P Bolivia'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Guía completa' : 'Complete guide'}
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
                {language === 'es' ? 'Convierte USDT a BOB' : 'Convert USDT to BOB'}
              </div>
            </Link>
            <Link
              to={localizedHref('/comprar-dolares', language)}
              className="p-3 bg-white dark:bg-gray-700 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-600 transition-colors"
            >
              <div className="font-medium text-gray-900 dark:text-white mb-1">
                {language === 'es' ? 'Comprar Dólares' : 'Buy Dollars'}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                {language === 'es' ? 'Usando USDT' : 'Using USDT'}
              </div>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

export default UsdtBolivia;



import { InlineFunding } from '../components/QrShortcut';
import { trackEvent } from '../utils/analytics';
import { cashLink } from '../data/cashQuote.js';
import { localizedHref } from '../utils/pageLocale.js';
import QuoteCheck from '../components/QuoteCheck.jsx';
import RateAlertFab from '../components/RateAlertFab';
import ReportLinks from '../components/ReportLinks';
import { amountValue, estimatePurchase, homeExchange } from '../utils/homeExchange.js';
import comparisonPaths from '../../../shared/bolivianoPaths.cjs';
import { estimateSale } from '../utils/estimateSale.js';
import HomeMarketSummary from '../components/HomeMarketSummary';
import { normalizeDollarRatePayload } from '../utils/dollarRateSearchCopy.js';
import Header from '../components/Header';
import SourceObservationPanel from '../components/SourceObservationPanel';
import { marketExamples } from '../utils/marketExamples.js';
import { rateReadingGuide } from '../data/rateReadingGuide';
import MobileHeroRates from '../components/MobileHeroRates';
import MobileMoneyActions from '../components/MobileMoneyActions';
import Footer from '../components/Footer';
import { HomeRateTabs, HomeReference } from '../components/HomeRateTabs';
import useHomeQuotes from '../hooks/useHomeQuotes';
import { formatRate } from '../utils/formatters';
import { getFinancialOffer } from '../config/referrals';
import RateTrioStrip from '../components/RateTrioStrip';
import TravelersGuideTeaser from '../components/TravelersGuideTeaser';
import AiCitationBlock from '../components/AiCitationBlock';
import NewsletterSignup from '../components/NewsletterSignup';
import ShareRate from '../components/ShareRate';
import LazyErrorBoundary from '../components/LazyErrorBoundary';
import DeferredSection from '../components/DeferredSection';
import { FinancialOfferButton } from '../components/FinancialOfferCard';
import { lazy, Suspense, useLayoutEffect, useState, useEffect, useMemo } from 'react';

// Lazy load heavy components for better performance
const BlueChart = lazy(() => import('../components/BlueChart'));
const NewsTabs = lazy(() => import('../components/NewsTabs'));
const SentimentNewsCard = lazy(() => import('../components/SentimentNewsCard'));
const RateAlertForm = lazy(() => import('../components/RateAlertForm'));

import PageMeta from '../components/PageMeta';
import Navigation from '../components/Navigation';
import { useLanguage } from '../contexts/LanguageContext';
import { Link } from 'react-router-dom';
import { articlesEs, articlesEn } from '../data/featuredArticleSummaries';
import { useRate } from '../contexts/RateContext';
import { getExchangeRateSpecification, getWebPage, getBreadcrumbList, getOrganizationSchema, getWebSiteSchema } from '../utils/seoSchema';
import { buildLiveRateSeoMeta, liveBobParts } from '../utils/seoRateMeta';
import { useAdsenseReady } from '../hooks/useAdsenseReady';
import AdSenseAutoAds from '../components/AdSenseAutoAds';
import GuidePlacement from '../components/GuidePlacement.jsx';

// Loading fallback component for lazy-loaded components
const ComponentLoader = () => (
  <div className="flex items-center justify-center py-8">
    <div className="animate-spin rounded-full h-8 w-8 border-4 border-gray-300 border-t-blue-600"></div>
  </div>
);

function Home() {
  // Signal to AdSense that this page has sufficient content
  // This prevents ads from loading on loading screens
  useAdsenseReady();
  
  const languageContext = useLanguage();
  const t = languageContext?.t || ((key) => key || '');
  const language = languageContext?.language || 'es';
  const { rateData: contextRate, error: rateError, isLoading: rateLoading } = useRate();
  const currentRate = contextRate;
  const examples = rateError ? null : marketExamples(currentRate, language);
  const [isNewsExpanded, setIsNewsExpanded] = useState(false);
  const [isArticlesExpanded, setIsArticlesExpanded] = useState(false);
  // Carry the active input across the initial HTML → React replacement.
  const [initial] = useState(() => {
    const fields = typeof document !== 'undefined' && document.querySelector('[data-quick-start]');
    const target = fields?.dataset?.edited === 'receive';
    const field = fields && fields.querySelector(target ? '#home-quick-receive' : '#home-quick-usd');
    return { target, value: field ? field.value : '100',
      cursor: field && field === document.activeElement ? field.selectionStart : null };
  });
  const [amount, setAmount] = useState(initial.value);
  const [target, setTarget] = useState(initial.target);
  useLayoutEffect(() => {
    if (initial.cursor == null) return;
    const field = document.getElementById(initial.target ? 'home-quick-receive' : 'home-quick-usd');
    field?.focus({ preventScroll: true });
    field?.setSelectionRange(initial.cursor, initial.cursor);
  }, [initial]);
  const [fromBob, setFromBob] = useState(false);
  const [task, setTask] = useState('');
  const p2pSelected = task === 'p2p';

  const exchange = homeExchange(currentRate, language);
  const { quote, select, setFeeId, cardRate, cardUpdatedAt } = useHomeQuotes(currentRate, language);
  const es = language === 'es';
  const showOfficial = quote.mode === 'official';
  const isCard = quote.mode === 'card';
  const dollar = quote.mode === 'blue' && quote.currency === 'USD';
  const homeOffer = {
    ...getFinancialOffer(language),
    id: fromBob ? 'eldorado_bob_usdt' : 'eldorado_usdt_bob',
    intent: fromBob ? 'buy_usdt' : 'sell_usdt',
    variant: 'intent_v5',
    cta: fromBob
      ? (es ? 'Abrir El Dorado para comprar' : 'Open El Dorado to buy')
      : (es ? 'Abrir El Dorado para vender' : 'Open El Dorado to sell'),
  };
  const cross = quote.mode === 'blue' && !dollar;
  const currency = quote.currency;

  useEffect(() => {
    const revealNewsTarget = () => {
      let hash;
      try { hash = decodeURIComponent(window.location.hash.slice(1)); } catch { return; }
      if (hash === 'home-news') setIsNewsExpanded(true);
    };
    revealNewsTarget();
    window.addEventListener('hashchange', revealNewsTarget);
    window.addEventListener('bolivia-blue:home-hash', revealNewsTarget);
    return () => {
      window.removeEventListener('hashchange', revealNewsTarget);
      window.removeEventListener('bolivia-blue:home-hash', revealNewsTarget);
    };
  }, []);

  const midRate = useMemo(() => {
    const buy = currentRate?.buy ?? currentRate?.buy_bob_per_usd;
    const sell = currentRate?.sell ?? currentRate?.sell_bob_per_usd;
    if (Number.isFinite(buy) && Number.isFinite(sell)) return (buy + sell) / 2;
    if (Number.isFinite(buy)) return buy;
    return null;
  }, [currentRate]);

  const liveSeo = buildLiveRateSeoMeta({
    ...normalizeDollarRatePayload(currentRate),
    language,
    page: 'home',
  });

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

  const needsRate = !quote.available || quote.stale || (quote.mode === 'blue' && Boolean(rateError)) ||
    (dollar && (liveSeo.isStale || !liveSeo.observedAt));
  // BCB quotes are from the bank's perspective, P2P quotes from the visitor's.
  const side = fromBob !== showOfficial ? 'buy' : 'sell';
  // Editing the desired payout keeps the same trade direction and spread.
  const entered = amountValue(amount);
  const inverse = !target || needsRate ? null : fromBob
    ? estimateSale(entered, quote[side]) : estimatePurchase(entered, quote[side]);
  const normalizedAmount = target ? amountValue(inverse) : entered;
  const quickResult = needsRate ? null : target ? (normalizedAmount ? entered : null)
    : fromBob ? estimatePurchase(normalizedAmount, quote[side])
    : estimateSale(normalizedAmount, quote[side]);
  const calculatorLink = (bob, value) => {
    const query = new URLSearchParams();
    if (value) query.set(bob ? 'bob' : 'usd', value);
    if (showOfficial) query.set('rate', 'official');
    if (!es) query.set('lang', 'en');
    return '/calculadora' + (query.size ? '?' + query : '');
  };
  const action = isCard ? { href: '#home-payment', label: es ? 'Comparar efectivo y tarjeta' : 'Compare cash and card' }
    : cross ? { href: '#home-history', label: es ? `Ver histórico de ${currency}` : `See ${currency} history` }
    : { href: calculatorLink(fromBob, normalizedAmount), label: exchange.more };
  const selectedSide = fromBob ? exchange.buy : exchange.sell;
  const appliedRate = formatRate(quote[side], currency);
  const hasMovement = dollar && !quote.stale &&
    [currentRate?.buy_change_24h, currentRate?.sell_change_24h].some(n => n != null && Number.isFinite(Number(n)));
  const rateDateModified = liveSeo.observedAt;

  // WebPage schema: authority, freshness, canonical (dateModified only when rate timestamp available)
  const webPageSchema = getWebPage({
    name: liveSeo.title,
    description: liveSeo.description,
    url: '/',
    dateModified: rateDateModified || undefined,
    inLanguage: language === 'es' ? 'es-BO' : 'en-US',
  });

  // Breadcrumb schema (reusable helper)
  const breadcrumbSchema = getBreadcrumbList([
    { name: language === 'es' ? 'Inicio' : 'Home', url: '/' }
  ]);

  // Page-specific schema only — brand Organization/WebSite come from PageMeta
  const allStructuredData = [...brandSchemas, webPageSchema, breadcrumbSchema, faqSchema];

  const schema = getExchangeRateSpecification(currentRate, language);
  if (schema && !liveSeo.isStale) allStructuredData.push(schema);
  const live = liveBobParts(currentRate);
  
  return (
    <div className="min-h-screen bg-brand-bg dark:bg-gray-900 transition-colors">
      <PageMeta
        includeBrandSchema={false}
        title={liveSeo.title}
        description={liveSeo.description}
        keywords={language === 'es'
          ? "bolivia blue, dólar blue hoy, dolar paralelo bolivia, binance p2p bolivia, cuanto esta el dolar en bolivia hoy, dolar blue bolivia, precio del dolar en bolivia hoy, cotizacion dolar bolivia hoy, bolivia blue rate, tipo de cambio bolivia, usdt bob"
          : "blue dollar today bolivia, parallel dollar bolivia, binance p2p bolivia, how much is the dollar in bolivia today, bolivia blue rate, exchange rate bolivia, usdt bob"}
        canonical="/"
        structuredData={allStructuredData}
      />
      
      <Header />

      {/* Navigation */}
      <Navigation />
      
      <AdSenseAutoAds />

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8 py-5 sm:py-8 md:py-6 space-y-6 sm:space-y-8 md:space-y-10 pb-[max(5rem,calc(3.5rem+env(safe-area-inset-bottom)))] md:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        {/* The same primary USD/BOB answer leads on mobile and desktop. */}
        <section data-home-rate-hero className="bb-home">
          <div className="bb-title">
            <div className="bb-heading">
              <h1 className="text-2xl md:text-5xl font-bold text-gray-900 dark:text-white leading-tight tracking-tight">
                {language === 'es' ? 'Dólar blue y paralelo en Bolivia hoy' : 'Bolivia blue dollar rate today'}
              </h1>
              <RateAlertFab inline />
            </div>
            <div className="bb-jumps">
              <Link to={language === 'es' ? '/dolar-blue-hoy' : '/dolar-blue-hoy?lang=en'}>{language === 'es' ? 'Gráfico del dólar blue hoy' : 'Today’s blue dollar chart'} <span aria-hidden>↗</span></Link>
              <Link to={language === 'es' ? '/cotiza-dolar-paralelo' : '/cotiza-dolar-paralelo?lang=en'}>{language === 'es' ? 'Cómo comparar ofertas' : 'Compare quotes'} <span aria-hidden>↗</span></Link>
            </div>
          </div>
          <div className="bb-deck" data-dollar-comparison>
            <div className="bb-market" data-market={quote.mode}>
              <div className="bb-landscape">
                <span>{quote.unit} / BOB</span>
                <small>{quote.heading}{hasMovement && ' · Δ 24 h'}</small>
                {dollar && <span className="sr-only">{language === 'es' ? 'Referencia P2P USDT/BOB · Bs por USD' : 'P2P USDT/BOB reference · Bs per USD'}</span>}
              </div>
              <HomeRateTabs language={language} mode={quote.mode} select={select} />
              <div id="home-quote" role="tabpanel" aria-labelledby={`home-tab-${quote.mode}`} tabIndex={0}>
                {dollar ? (
                  <>
                    <MobileHeroRates live={live} rate={currentRate} loading={rateLoading} error={rateError} language={language} />
                    {exchange.board && <div className="bb-board">
                      <span title={exchange.board}>{exchange.boardShort ?? exchange.board}</span>
                      {exchange.gap && <span title={exchange.gapTitle}>{es ? 'Brecha' : 'P2P gap'} <b>{exchange.gap}</b></span>}
                    </div>}
                    {exchange.warning && <strong className="bb-warning">{exchange.warning}</strong>}
                  </>
                ) : (
                  <HomeReference quote={quote} language={language} setFeeId={setFeeId} loading={rateLoading}
                    mid={liveSeo.isStale || rateError ? null : midRate} />
                )}
              </div>
            </div>
            <div className="bb-convert google-anno-skip">
              <div className="bb-convert-title">
                <h2>{exchange.title}</h2>
                <a href={comparisonPaths[language]}>{exchange.euro} <span aria-hidden>↗</span></a>
              </div>
              <div className="bb-fields grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
                <label htmlFor="home-quick-usd">
                  <span>{isCard ? (es ? 'Monto' : 'Amount') : exchange.input} · {fromBob ? 'BOB' : quote.unit}</span>
                  <input id="home-quick-usd" type="text" inputMode="decimal" autoComplete="off" maxLength={17}
                    value={target ? normalizedAmount : amount} placeholder="0" onChange={e => { setTarget(false); setAmount(e.target.value); }}
                    aria-invalid={Boolean(!target && amount && !entered)} onFocus={e => e.target.select()} />
                </label>
                <button className="bb-swap" type="button" title={exchange.swap} aria-label={exchange.swap}
                  onClick={() => {
                    setTarget(false);
                    setFromBob(!fromBob);
                    setAmount(quickResult ? String(Number(quickResult)) : fromBob ? '100' : '1000');
                  }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" stroke="currentColor" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M4 8h16l-4-4M20 16H4l4 4" />
                  </svg>
                </button>
                <label className="bb-receive" htmlFor="home-quick-receive">
                  <span id="home-receive">{isCard ? (es ? 'Equivale' : 'Equivalent') : exchange.output} · {fromBob ? quote.unit : 'BOB'}</span>
                  <input id="home-quick-receive" type="text" inputMode="decimal" autoComplete="off" maxLength={17}
                    value={target ? amount : quickResult ?? ''} placeholder="0"
                    onChange={e => { setTarget(true); setAmount(e.target.value); }}
                    aria-invalid={Boolean(target && amount && !entered)} onFocus={e => e.target.select()} />
                </label>
              </div>
              <div className="bb-presets">
                {[50, 100, 500, 1000].map(value => {
                  const bob = value === 1000;
                  const label = `${value} ${bob ? 'BOB' : currency}`;
                  const active = bob === fromBob && Number(normalizedAmount) === value;
                  const choose = () => { setTarget(false); setAmount(String(value)); setFromBob(bob); };
                  return isCard || cross
                    ? <button key={value} type="button" aria-pressed={active} onClick={choose}>{label}</button>
                    : <a key={value} href={calculatorLink(bob, value)}
                      aria-label={label + (bob ? ` → ${quote.unit}` : ' → BOB')}
                      aria-current={active ? 'true' : undefined}
                      onClick={e => {
                        if (e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.button !== 0) return;
                        e.preventDefault();
                        choose();
                      }}>{label}</a>;
                })}
              </div>
              <p className="bb-hint" aria-live="polite">
                {!quickResult && <strong>{needsRate ? exchange.noPrice : entered ? exchange.tooSmall : exchange.missing} · </strong>}
                {quickResult && <span className="sr-only">{normalizedAmount} {fromBob ? 'BOB' : quote.unit} → {quickResult} {fromBob ? quote.unit : 'BOB'}</span>}
                {quickResult && !isCard && <b>{showOfficial ? 'BCB' : selectedSide} · {appliedRate} &nbsp;</b>}
                {dollar ? exchange.hint : quote.hint}
              </p>
              <a className="bb-primary" href={action.href}>{action.label}<span aria-hidden>→</span></a>
            </div>
          </div>
          {dollar && quickResult && (
            <aside data-referral-task="dollar" className="google-anno-skip max-w-3xl mx-auto mt-3 p-4 rounded-xl border border-amber-300 bg-amber-50 dark:bg-gray-900 text-left text-gray-900 dark:text-white">
              <h2 className="mb-2 font-bold" id="money-task">{es ? '¿Qué querés hacer?' : 'What do you want to do?'}</h2>
              <div role="group" aria-labelledby="money-task" className="grid grid-cols-2 gap-2 rounded-xl bg-white p-1 dark:bg-gray-800">
                <Link className="flex min-h-11 items-center justify-center rounded-lg text-center text-sm font-semibold text-sky-800 underline dark:text-sky-200"
                  to={localizedHref('/comparar-qr-tarjeta#pay-qr', language)}
                  aria-expanded={task === 'qr'}
                  onClick={event => {
                    if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
                    event.preventDefault();
                    if (task !== 'qr') trackEvent('qr_guide_opened', { language, placement: 'home_qr', funding_route: 'choose' });
                    setTask(task === 'qr' ? '' : 'qr');
                  }}>
                  {es ? 'Pagar con QR' : 'Pay by QR'}
                </Link>
                <Link className="flex min-h-11 items-center justify-center rounded-lg text-center text-sm font-semibold text-sky-800 underline dark:text-sky-200"
                  to={cashLink(language).href}>
                  {es ? 'Cambiar USD en efectivo' : 'Exchange USD cash'}
                </Link>
                {[true, false].map(buy => (
                  <button type="button" key={String(buy)} data-buy-preview={buy || undefined} aria-pressed={p2pSelected && buy === fromBob}
                    className={`min-h-11 rounded-lg text-sm font-semibold ${p2pSelected && buy === fromBob ? 'bg-gray-900 text-white dark:bg-white dark:text-gray-900' : ''}`}
                    onClick={() => {
                      setTask('p2p');
                      if (!p2pSelected || buy !== fromBob) {
                        trackEvent('p2p_direction_selected', { language, placement: 'home_converter', intent: buy ? 'buy_usdt' : 'sell_usdt' });
                      }
                      if (buy === fromBob) return;
                      setTarget(false);
                      setFromBob(buy);
                      setAmount(String(Number(quickResult)));
                    }}>
                    {buy ? (es ? 'Comprar USDT con Bs' : 'Buy USDT with BOB') : (es ? 'Vender USDT por Bs' : 'Sell USDT for BOB')}
                  </button>
                ))}
              </div>
              {task === 'qr' && <InlineFunding language={language} placement="home_qr" />}
              {p2pSelected && <>
                <h3 aria-live="polite" className="mt-3 font-bold break-words">{fromBob
                  ? (es ? `Buscá ofertas para Bs ${normalizedAmount}` : `Find offers for ${normalizedAmount} BOB`)
                  : (es ? 'Recibí bolivianos por tus USDT' : 'Get bolivianos for your USDT')}</h3>
                <p className="text-sm mt-1">{fromBob
                  ? (es ? 'En El Dorado, elegí BOB y revisá cuántos USDT recibís después de comisiones.' : 'Choose BOB in El Dorado and check how much USDT you receive after fees.')
                  : (es ? 'Para vender necesitás USDT y un medio de cobro a tu nombre. Revisá los límites y comisiones en El Dorado.' : 'To sell, you need USDT and a payout method in your own name. Check limits and fees in El Dorado.')}</p>
                <div className="mt-3 flex flex-wrap items-center gap-x-4">
                  <FinancialOfferButton placement="home_converter" offer={homeOffer} className="w-full sm:w-auto" />
                  <Link className="inline-flex min-h-11 items-center text-sm underline" state={fromBob ? { buyerBudget: normalizedAmount } : null}
                    to={`/comprar-dolares?intent=buy_usdt&operation=${fromBob ? 'buy' : 'sell'}${es ? '' : '&lang=en'}#guia`}>
                    {es ? 'Ver los pasos y costos' : 'See steps and fees'}
                  </Link>
                </div>
                <p className="text-xs">{es ? 'Abre la app o su descarga. Requiere verificar tu identidad. No crea una orden.' : 'Opens the app or download page. Identity verification required. No order is placed.'}</p>
                <p className="text-xs mt-1">{es ? 'Enlace de referido. Podemos recibir una comisión. USDT es un criptoactivo, no efectivo USD.' : 'Referral link. We may earn a commission. USDT is a cryptoasset, not USD cash.'}</p>
              </>}
            </aside>
          )}
          {dollar && quickResult && <QuoteCheck key={String(fromBob)} es={es} amount={normalizedAmount} buying={fromBob} reference={quote[side]} />}
          <HomeMarketSummary language={language} />
          <div className="bb-tools">
            <AiCitationBlock
              answerOverride={liveSeo.answer}
              summaryLabel={language === 'es' ? 'Referencia P2P · Bolivia Blue' : 'P2P reference · Bolivia Blue'}
              language={language}
              buy={currentRate?.buy ?? currentRate?.buy_bob_per_usd}
              sell={currentRate?.sell ?? currentRate?.sell_bob_per_usd}
              updatedAt={currentRate?.updated_at_iso}
              sourcesUsed={currentRate?.sources_used}
              citePath="/"
              className="bb-why text-left"
            />
            <div className="bb-share"><ShareRate compact placement="home_hero" /></div>
            <div className="hidden md:flex flex-wrap items-center justify-center gap-3 mt-4" data-home-secondary-actions>
              <Link
                to={localizedHref('/efectivo-o-tarjeta-bolivia', language)}
                className="inline-flex h-11 items-center justify-center rounded-xl bg-sky-500 px-5 text-sm font-bold text-white shadow-md shadow-sky-500/25 transition hover:bg-sky-400"
              >
                {language === 'es' ? 'Efectivo vs. tarjeta hoy' : 'Cash vs. card today'}
              </Link>
              <Link
                to={localizedHref('/comprar-dolares', language)}
                className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-300 dark:border-gray-600 bg-white/70 dark:bg-gray-800/70 px-5 text-sm font-semibold text-gray-800 dark:text-gray-100 backdrop-blur transition hover:bg-white dark:hover:bg-gray-800"
              >
                {language === 'es' ? 'Cómo comprar dólares' : 'How to buy dollars'}
              </Link>
              <a
                href="#price-alerts"
                className="inline-flex h-11 items-center justify-center rounded-xl border border-gray-300 dark:border-gray-600 bg-white/70 dark:bg-gray-800/70 px-5 text-sm font-semibold text-gray-800 dark:text-gray-100 backdrop-blur transition hover:bg-white dark:hover:bg-gray-800"
              >
                {language === 'es' ? 'Crear alerta' : 'Set a price alert'}
              </a>
            </div>
            <div className="mt-3 flex flex-col md:hidden items-center gap-2">
              <MobileMoneyActions language={language} />
            </div>
          </div>
        </section>
        <div className="bb-evidence">
          <SourceObservationPanel homepage rate={currentRate} language={language} loading={rateLoading} error={rateError} />
          <ReportLinks language={language} />
        </div>

        {/* Chart */}
        <section>
          <DeferredSection
            id="home-history"
            title={t('historicalPriceChart')}
            description={language === 'es' ? 'Explorá el historial de compra y venta P2P por período.' : 'Explore historical P2P buy and sell rates by period.'}
            language={language}
            className="min-h-[440px] sm:min-h-[480px] md:min-h-[600px]"
          >
            <BlueChart showOfficial={showOfficial} />
          </DeferredSection>
        </section>

        {/* Rates + buy CTA — first composition */}
        <div className="relative rounded-2xl px-1 py-4 sm:px-4 sm:py-6 -mx-1 sm:mx-0 bg-gradient-to-b from-sky-50/90 via-transparent to-transparent dark:from-sky-950/40 dark:via-transparent">
          <section>
            <div className="mt-4 max-w-5xl mx-auto scroll-mt-44" id="home-payment">
              <RateTrioStrip
                compact
                cardRate={cardRate}
                cardUpdatedAt={cardUpdatedAt}
                showOfficialReference={false}
                buy={currentRate?.buy ?? currentRate?.buy_bob_per_usd}
                sell={currentRate?.sell ?? currentRate?.sell_bob_per_usd}
                officialBuy={currentRate?.official_buy ?? currentRate?.officialBuy}
                officialSell={currentRate?.official_sell ?? currentRate?.officialSell}
                officialMid={currentRate?.official_mid}
                officialObservation={currentRate?.official_observation}
                language={language}
                updatedAt={currentRate?.updated_at_iso}
              />
            </div>
            <div className="mt-4 max-w-5xl mx-auto rounded-xl border border-sky-200 dark:border-sky-800 bg-white dark:bg-gray-800 p-4 flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-gray-900 dark:text-white">{language === 'es' ? '¿Pagar con QR o tarjeta?' : 'Pay by QR or card?'}</h2><p className="text-sm text-gray-600 dark:text-gray-300">{language === 'es' ? 'Compará la cotización de tu app y todas las comisiones para la misma compra.' : 'Compare your app quote and all fees for the same purchase.'}</p></div><Link className="inline-flex min-h-11 items-center rounded-lg bg-sky-700 text-white px-4 py-2 font-semibold" to={`/comparar-qr-tarjeta${language === 'en' ? '?lang=en' : ''}`}>{language === 'es' ? 'Comparar QR y tarjeta →' : 'Compare QR and card →'}</Link></div>
            <p className="mt-3 text-center flex flex-wrap justify-center gap-2">
              <Link to={language === 'es' ? '/real-a-boliviano' : '/real-a-boliviano?lang=en'} className="rounded-lg bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                {language === 'es' ? 'Real brasileño (BRL a BOB) →' : 'Brazilian real (BRL to BOB) →'}
              </Link>
              <Link
                to={language === 'es' ? '/euro-a-boliviano' : '/euro-a-boliviano?lang=en'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-500/10 px-4 py-2 text-sm font-semibold text-indigo-700 hover:bg-indigo-500/20 dark:text-indigo-300"
              >
                {language === 'es' ? 'Ver euro blue (EUR a BOB) →' : 'See euro blue (EUR to BOB) →'}
              </Link>
              <Link
                to={language === 'es' ? '/peso-a-boliviano' : '/peso-a-boliviano?lang=en'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-purple-500/10 px-4 py-2 text-sm font-semibold text-purple-700 hover:bg-purple-500/20 dark:text-purple-300"
              >
                {language === 'es' ? 'Ver peso colombiano (COP a BOB) →' : 'See Colombian peso (COP to BOB) →'}
              </Link>
              <Link
                to={language === 'es' ? '/sol-a-boliviano' : '/sol-a-boliviano?lang=en'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500/10 px-4 py-2 text-sm font-semibold text-amber-800 hover:bg-amber-500/20 dark:text-amber-300"
              >
                {language === 'es' ? 'Sol peruano (PEN a BOB) →' : 'Peruvian sol (PEN to BOB) →'}
              </Link>
              <Link
                to={language === 'es' ? '/peso-argentino-a-boliviano' : '/peso-argentino-a-boliviano?lang=en'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-sky-500/10 px-4 py-2 text-sm font-semibold text-sky-800 hover:bg-sky-500/20 dark:text-sky-300"
              >
                {language === 'es' ? 'Peso argentino (ARS a BOB) →' : 'Argentine peso (ARS to BOB) →'}
              </Link>
              <Link
                to={language === 'es' ? '/peso-chileno-a-boliviano' : '/peso-chileno-a-boliviano?lang=en'}
                className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/10 px-4 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-500/20 dark:text-rose-300"
              >
                {language === 'es' ? 'Peso chileno (CLP a BOB) →' : 'Chilean peso (CLP to BOB) →'}
              </Link>
            </p>
            <nav
              className="mt-3 flex flex-wrap justify-center gap-2 text-xs sm:text-sm"
              aria-label={language === 'es' ? 'Cotización por ciudad' : 'Rate by city'}
            >
              <Link
                to={localizedHref('/dolar-blue-santa-cruz', language)}
                className="rounded-full border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-gray-700 dark:text-gray-300 hover:border-sky-400 hover:text-sky-700 dark:hover:text-sky-300"
              >
                Santa Cruz
              </Link>
              <Link
                to={localizedHref('/dolar-blue-la-paz', language)}
                className="rounded-full border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-gray-700 dark:text-gray-300 hover:border-sky-400 hover:text-sky-700 dark:hover:text-sky-300"
              >
                La Paz
              </Link>
              <Link
                to={localizedHref('/dolar-blue-cochabamba', language)}
                className="rounded-full border border-gray-200 dark:border-gray-700 px-3 py-1.5 text-gray-700 dark:text-gray-300 hover:border-sky-400 hover:text-sky-700 dark:hover:text-sky-300"
              >
                Cochabamba
              </Link>
            </nav>
            <TravelersGuideTeaser language={language} />
          </section>

          <section id="price-alerts" className="mt-5 sm:mt-6">
            <LazyErrorBoundary>
              <Suspense fallback={<ComponentLoader />}>
                <RateAlertForm />
              </Suspense>
            </LazyErrorBoundary>
            <div className="mt-4 max-w-2xl mx-auto">
              <NewsletterSignup source="homepage" compact />
            </div>
          </section>
        </div>

        <section className="max-w-3xl mx-auto space-y-4 text-gray-700 dark:text-gray-200" data-rate-reading-guide>
          <div className="flex flex-wrap gap-4 text-sm text-sky-700 dark:text-sky-300 underline">
            <Link to={localizedHref('/plataformas', language)}>{es ? 'Plataformas y comisiones' : 'Platforms and fees'}</Link>
            <Link to={localizedHref('/acerca-de', language)}>{es ? 'Quién publica los datos' : 'Who publishes the rates'}</Link>
            <Link to={localizedHref('/que-es-dolar-blue', language)}>{es ? '¿Qué es el dólar blue?' : 'What is the blue dollar?'}</Link>
            <Link to={localizedHref('/usdt-bolivia', language)}>{es ? 'Cómo convertir USDT a bolivianos' : 'How to convert USDT to bolivianos'}</Link>
            <a href={es ? '/?lang=en' : '/'} hrefLang={es ? 'en' : 'es'} lang={es ? 'en' : 'es'}>
              {es ? 'View rates in English' : 'Ver cotizaciones en español'}
            </a>
            <Link to={localizedHref('/comparacion', language)}>{es ? 'Brecha entre el dólar blue y el oficial' : 'Blue vs. official exchange rate'}</Link>
          </div>
          {examples && <div className="space-y-2" data-market-examples>
            <h2 className="text-xl font-bold">{examples.title}</h2>
            <p className="text-sm">{examples.note}</p>
            <table className="w-full text-sm text-right tabular-nums">
              <caption className="text-left pb-2"><time dateTime={examples.iso}>{examples.stamp}</time></caption>
              <thead><tr>{examples.labels.map(label => <th scope="col" key={label} className="p-2 first:text-left">{label}</th>)}</tr></thead>
              <tbody>{examples.rows.map(row => <tr key={row.amount} className="border-t">
                <th scope="row" className="p-2 text-left"><Link className="underline text-sky-700 dark:text-sky-300" to={row.href}>{row.amount}</Link></th>
                <td className="p-2">{row.buy}</td><td className="p-2">{row.sell}</td>
              </tr>)}</tbody>
            </table>
          </div>}
          <h2 className="text-2xl font-bold">{rateReadingGuide(language).heading}</h2>
          {rateReadingGuide(language).items.map(([question, answer], index) => (
            <div key={index}>
              <h3 className="font-semibold">{question}</h3>
              <p className="text-sm">{answer}</p>
              {index === 1 && <GuidePlacement language={language}
                observation={rateLoading || rateError ? null : examples?.iso} />}
            </div>
          ))}
        </section>

        {/* Combined Sentiment + News Card — after chart on mobile */}
        <section>
          <DeferredSection
            id="home-sentiment"
            title={language === 'es' ? 'Sentimiento del USD hoy' : "Today's USD sentiment"}
            description={language === 'es' ? 'Noticias recientes y su análisis de sentimiento sobre el dólar.' : 'Recent news and its sentiment analysis about the dollar.'}
            language={language}
            className="min-h-[320px]"
          >
            <SentimentNewsCard />
          </DeferredSection>
        </section>


        {/* News & Twitter Tabs - Collapsible on Mobile */}
        <section>
          <div className="md:hidden">
            <button
              onClick={() => setIsNewsExpanded(!isNewsExpanded)}
              aria-expanded={isNewsExpanded}
              aria-controls="home-news-panel"
              className="w-full flex items-center justify-between p-4 bg-gray-100 dark:bg-gray-800 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors mb-2"
            >
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                {language === 'es' ? 'Noticias y Twitter' : 'News & Twitter'}
              </h2>
              <svg
                className={`w-5 h-5 text-gray-600 dark:text-gray-400 transition-transform ${isNewsExpanded ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
          <div id="home-news-panel" className={`${isNewsExpanded ? 'block' : 'hidden'} md:block`}>
            <DeferredSection
              id="home-news"
              title={language === 'es' ? 'Noticias económicas y archivo de X' : 'Economic news and X archive'}
              description={language === 'es' ? 'Consultá las noticias económicas y cambiá de pestaña para ver el archivo de X.' : 'Read economic news and switch tabs to browse the X archive.'}
              language={language}
              forceLoad={isNewsExpanded}
              className="min-h-[480px]"
            >
              <NewsTabs />
            </DeferredSection>
          </div>
        </section>

        {/* Featured Blog Articles - Collapsible on Mobile */}
        <section className="bg-gradient-to-br from-purple-50 to-pink-50 dark:from-gray-800 dark:to-gray-900 rounded-xl sm:rounded-2xl p-4 sm:p-8 shadow-xl">
          <div className="md:hidden mb-3">
            <button
              onClick={() => setIsArticlesExpanded(!isArticlesExpanded)}
              className="w-full flex items-center justify-between p-4 bg-white dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
            >
              <div className="text-left">
                <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-1">
                  {language === 'es' ? 'Guías y Recursos' : 'Guides & Resources'}
                </h2>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {language === 'es' 
                    ? 'Aprende todo sobre el dólar blue, USDT y finanzas en Bolivia'
                    : 'Learn everything about the blue dollar, USDT and finance in Bolivia'}
                </p>
              </div>
              <svg
                className={`w-5 h-5 text-gray-600 dark:text-gray-400 transition-transform flex-shrink-0 ml-2 ${isArticlesExpanded ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
          <div className={`${isArticlesExpanded ? 'block' : 'hidden'} md:block`}>
            <div className="hidden md:flex items-center justify-between mb-6">
              <div>
                <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-white mb-2">
                  {language === 'es' ? 'Guías y Recursos' : 'Guides & Resources'}
                </h2>
                <p className="text-gray-600 dark:text-gray-300">
                  {language === 'es' 
                    ? 'Aprende todo sobre el dólar blue, USDT y finanzas en Bolivia'
                    : 'Learn everything about the blue dollar, USDT and finance in Bolivia'}
                </p>
              </div>
              <Link
                to={localizedHref('/blog', language)}
                className="hidden sm:inline-flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
              >
                {language === 'es' ? 'Ver Todos' : 'View All'}
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                </svg>
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-6">
            {(language === 'es' ? articlesEs : articlesEn)
              .filter(a => a.featured)
              .slice(0, 2)
              .map((article) => (
                <Link
                  key={article.id}
                  to={`/blog/${article.slug || article.id}`}
                  className="group bg-white dark:bg-gray-800 rounded-lg sm:rounded-xl p-4 sm:p-5 shadow-lg hover:shadow-2xl transition-all border-2 border-transparent hover:border-purple-500"
                >
                  <div className="mb-3">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="px-2 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 rounded text-xs font-semibold">
                        {article.category}
                      </span>
                      {article.readTime && (
                        <span className="text-xs text-gray-500 dark:text-gray-400">{article.readTime}</span>
                      )}
                    </div>
                    <h3 className="font-bold text-gray-900 dark:text-white group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors mb-2 line-clamp-2">
                      {article.title}
                    </h3>
                    <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                      {article.excerpt}
                    </p>
                  </div>
                  <div className="flex items-center justify-between text-sm mt-3 pt-3">
                    <span className="text-gray-500 dark:text-gray-400">{article.author}</span>
                    <span className="text-purple-600 dark:text-purple-400 font-medium group-hover:underline flex items-center gap-1">
                      {language === 'es' ? 'Leer' : 'Read'}
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>
                    </span>
                  </div>
                </Link>
              ))}
          </div>

            <Link
              to={localizedHref('/blog', language)}
              className="sm:hidden mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors font-medium"
            >
              {language === 'es' ? 'Ver Todos los Artículos' : 'View All Articles'}
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </Link>
          </div>
        </section>


        {/* Social Share Section */}


        {/* Citation and data resources */}
        <section className="mt-10 rounded-2xl border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/30 p-5 sm:p-6">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
            {language === 'es' ? 'Para medios y sitios web' : 'For media and websites'}
          </h2>
          <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
            {language === 'es'
              ? 'Consultá la metodología, descargá datos históricos o guardá una lectura con fecha y hora desde el kit de prensa.'
              : 'Review the methodology, download historical data, or save a timestamped observation from the press kit.'}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link
              to={localizedHref('/widget', language)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700"
            >
              Widget
            </Link>
            <Link
              to={localizedHref('/prensa', language)}
              className="px-4 py-2 bg-white dark:bg-gray-800 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700 rounded-lg text-sm font-semibold"
            >
              {language === 'es' ? 'Kit de prensa' : 'Press kit'}
            </Link>
            <Link
              to={localizedHref('/datos-historicos', language)}
              className="px-4 py-2 bg-white dark:bg-gray-800 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700 rounded-lg text-sm font-semibold"
            >
              CSV / JSON
            </Link>
            <Link
              to={localizedHref('/fuente-de-datos', language)}
              className="px-4 py-2 bg-white dark:bg-gray-800 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700 rounded-lg text-sm font-semibold"
            >
              {language === 'es' ? 'Método y fuentes' : 'Method and sources'}
            </Link>
          </div>
        </section>

      </main>

      <Footer />
    </div>
  );
}

export default Home;

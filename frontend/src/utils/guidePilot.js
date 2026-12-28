import { pauseMobileAutoAds, hasMinimumContent } from './adsenseLoader.js';
import { setGuideContext, trackEvent } from './analytics.js';

// A reviewed source change is required. No URL, storage or remote flag can
// activate this build. Never put account credentials here.
export const release = Object.freeze({
  mode: 'off', // off | measure | sponsor | manual
  verified: false,
  autoAdsOffVerified: false,
  id: 'guide_v1',
  percent: 5,
  slot: '',
  sponsor: '', // approved plain-text brand, no links or HTML
});

export let pilot = null;
const publisher = 'ca-pub-3497294777171749';

function permitted() {
  try {
    const p = window.bbGuidePermission?.();
    return p?.advertising === true && p.measurement === true &&
      window['ga-disable-G-WRN4D234F2'] !== true;
  } catch { return false; }
}

function phone() {
  return window.innerWidth >= 360 && window.innerWidth < 768 &&
    (navigator.maxTouchPoints > 0 || window.matchMedia?.('(any-pointer: coarse)').matches === true) &&
    pauseMobileAutoAds();
}

function eligible() {
  return window.top === window && location.pathname === '/' &&
    location.hash === '' && !document.prerendering && document.visibilityState === 'visible' &&
    typeof IntersectionObserver === 'function' && phone() && permitted();
}

export function approved(c) {
  if (c.verified !== true || !/^[a-z][a-z0-9_]{2,30}$/.test(c.id) ||
      !Number.isInteger(c.percent) || c.percent < 1 || c.percent > 50) return false;
  if (c.mode === 'measure') return true;
  if (c.mode === 'sponsor') return typeof c.sponsor === 'string' &&
    /^[\p{L}\d .&-]{2,24}$/u.test(c.sponsor.trim());
  return c.mode === 'manual' && c.autoAdsOffVerified === true &&
    typeof c.slot === 'string' && /^[1-9]\d{9}$/.test(c.slot);
}

// One random assignment per direct home document, before the first React
// render, independent of scroll, fill, partner choice and quote availability.
export function startGuidePilot(c = release) {
  if (pilot || !approved(c) || typeof window === 'undefined') return;
  try {
    if (window.location.origin !== 'https://www.boliviablue.com' || !eligible()) return;
    const treatment = c.mode !== 'measure' && crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32 < c.percent / 100;
    const fields = {
      mb_test: c.id, mb_mode: c.mode, mb_arm: treatment ? 'unit' : 'holdout',
      mb_doc: crypto.randomUUID(), mb_placement: 'home_guide_q2',
      mb_lang: new URLSearchParams(location.search).get('lang') === 'en' ? 'en' : 'es',
    };
    pilot = { c, treatment, reached: false, attempted: false, owner: null };
    setGuideContext(() => permitted() ? fields : {});
    trackEvent('mb_assigned', { non_interaction: true });
  } catch { pilot = null; }
}

const report = (stage) => {
  if (permitted()) trackEvent('mb_stage', { mb_stage: stage, non_interaction: true });
};

function interfaceClear() {
  // MobileMenu keeps its closed, translated dialog mounted in a portal.
  // Accept only its explicitly closed state. Any other dialog blocks.
  const drawer = document.getElementById('mobile-nav-drawer');
  if (drawer && (!document.querySelector('[aria-controls="mobile-nav-drawer"][aria-expanded="false"]') ||
      !drawer.classList.contains('translate-x-full') || drawer.getBoundingClientRect().left < innerWidth - 1)) return false;
  return !document.querySelector(
    '.error-boundary,[data-home-startup-notice],dialog[open],[aria-busy="true"],' +
    '[role="dialog"]:not(#mobile-nav-drawer),[aria-modal="true"]:not(#mobile-nav-drawer)'
  );
}

function pageReady(node, iso) {
  const age = Date.now() - Date.parse(iso);
  const guide = node.closest('main [data-rate-reading-guide]');
  const box = node.getBoundingClientRect();
  // Header and bottom bar must both clear the entire creative at request.
  const top = document.querySelector('[data-site-header]')?.getBoundingClientRect().bottom ?? 0;
  const bottom = document.querySelector('[data-mobile-tabs]')?.getBoundingClientRect().top ?? innerHeight;
  return node.isConnected && eligible() && age >= 0 && age <= 1200000 &&
    box.width >= 250 && box.height >= 100 && box.left >= 0 && box.right <= innerWidth - 80 &&
    box.top >= Math.max(top, 0) + 24 && box.bottom <= Math.min(bottom, innerHeight) - 32 &&
    guide?.querySelectorAll('h3 + p').length >= 3 &&
    interfaceClear() &&
    !document.activeElement?.matches('input,select,textarea,[contenteditable="true"]') &&
    !node.closest('[hidden],[inert],[aria-hidden="true"]') &&
    (!node.checkVisibility || node.checkVisibility({ opacityProperty: true, visibilityProperty: true })) &&
    hasMinimumContent();
}

async function switchOn(c, signal) {
  const r = await fetch('/mobile-guide.json', {
    cache: 'no-store', credentials: 'omit', redirect: 'error', signal,
  });
  if (!r.ok || !r.headers.get('content-type')?.includes('application/json')) return false;
  const flag = await r.json();
  return flag.enabled === true && flag.id === c.id && flag.mode === c.mode;
}

// A manual unit uses the same SDK as Auto ads. A clean document and a
// verified site-wide dashboard shutdown are prerequisites, not SDK options.
function manual(node, c, ready, signal, done, showLabel) {
  if (window.adsbygoogle || document.querySelector('script[src*="adsbygoogle"],ins.adsbygoogle')) {
    done('conflict');
    return;
  }
  const script = document.createElement('script');
  script.async = true;
  script.crossOrigin = 'anonymous';
  script.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + publisher;
  script.addEventListener('error', () => done('sdk_error'), { signal, once: true });
  script.addEventListener('load', async () => {
    try {
      if (!ready() || !await switchOn(c, signal) || !ready() ||
          document.querySelector('ins.adsbygoogle') ||
          document.querySelectorAll('script[src*="adsbygoogle"]').length !== 1 ||
          typeof window.adsbygoogle?.push !== 'function') return done('cancelled');
      // Google Help 9183363, expandable width and fixed height.
      const unit = document.createElement('ins');
      unit.className = 'adsbygoogle';
      unit.style.cssText = 'display:block;min-width:120px;max-width:480px;width:100%;height:100px';
      unit.dataset.adClient = publisher;
      unit.dataset.adSlot = c.slot;
      node.appendChild(unit);
      window.adsbygoogle.push({});
      showLabel();
      done('queued'); // Not a billable impression. Never instrument the creative.
    } catch { done('unit_error'); }
  }, { signal, once: true });
  document.head.appendChild(script);
  report('sdk_start');
}

// Each eligible document gets at most one attempt, including errors, no fill,
// Strict Mode effects, page restores and SPA remounts. Never refresh an ad.
export function observeGuide(p, node, getIso, showLabel) {
  if (!p || !node || p.attempted || (p.owner && p.owner !== node)) return;
  p.owner = node;
  const controller = new AbortController();
  const { signal } = controller;
  let timer;
  const ready = () => !signal.aborted && pageReady(node, getIso());
  const stop = () => {
    clearTimeout(timer);
    controller.abort();
    observer.disconnect();
  };
  const done = (stage) => {
    if (!signal.aborted) report(stage);
    stop();
  };
  const observer = new IntersectionObserver(async ([entry]) => {
    if (signal.aborted || p.attempted || !entry?.isIntersecting) return;
    if (!p.reached && permitted() && location.pathname === '/' && !document.hidden) {
      p.reached = true;
      report('reach');
    }
    if (!p.treatment) return stop();
    if (entry.intersectionRatio < 1) return;
    try {
      if (!ready()) {
        if (!p.blocked) { p.blocked = true; report('ineligible'); }
        return;
      }
      p.attempted = true;
      observer.disconnect();
      timer = setTimeout(() => done('timeout'), 8000);
      if (!await switchOn(p.c, signal) || !ready()) return done('cancelled');
      if (p.c.mode === 'sponsor') {
        showLabel();
        done('sponsor_render');
      } else if (p.c.mode === 'manual') {
        manual(node, p.c, ready, signal, done, showLabel);
      }
    } catch { done('unavailable'); }
  }, { rootMargin: '-120px 0px -112px 0px', threshold: [0, 1] });
  window.addEventListener('pagehide', stop, { signal });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
  }, { signal });
  window.addEventListener('bb-guide-stop', stop, { signal });
  observer.observe(node);
  return stop;
}

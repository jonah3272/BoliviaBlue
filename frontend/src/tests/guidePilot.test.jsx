// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://www.boliviablue.com/"}
import { beforeEach, afterEach, vi, it, expect } from 'vitest';
import { act, render, cleanup } from '@testing-library/react';
import { StrictMode } from 'react';
import GuidePlacement from '../components/GuidePlacement.jsx';
import * as live from '../utils/guidePilot.js';
import flag from '../../public/mobile-guide.json?raw';

const manual = { mode: 'manual', verified: true, autoAdsOffVerified: true,
  id: 'fixture_only', slot: '1234567890', percent: 5 };
const sponsor = { ...manual, mode: 'sponsor', autoAdsOffVerified: false, sponsor: 'Demo' };
const sdk = () => document.querySelector('script[src*="adsbygoogle"]');
const valid = () => new Date(Date.now() - 3000).toISOString();
const hit = { isIntersecting: true, intersectionRatio: 1 };
const geo = { left: 12, right: 298, top: 265, bottom: 365, width: 286, height: 100 };
let api, observers, node, permission, stop, event, flagResult;
const tick = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const intersect = async (entry = hit) => observers.at(-1).fn([entry]);
function observe(config = manual, iso = valid, show = vi.fn()) {
  api.startGuidePilot(config);
  stop = api.observeGuide(api.pilot, node, iso, show);
  return show;
}
async function loaded(push = vi.fn()) {
  window.adsbygoogle = { push };
  sdk().dispatchEvent(new Event('load'));
  await tick();
  return push;
}

beforeEach(async () => {
  vi.resetModules();
  history.replaceState({}, '', '/?lang=en');
  observers = [];
  permission = { advertising: true, measurement: true };
  flagResult = { enabled: true, id: manual.id, mode: 'manual' };
  vi.stubGlobal('innerWidth', 390);
  vi.stubGlobal('innerHeight', 844);
  vi.stubGlobal('crypto', { getRandomValues: a => a.fill(0), randomUUID: () => 'test-doc' });
  vi.stubGlobal('bbGuidePermission', () => permission);
  vi.stubGlobal('gtag', event = vi.fn());
  vi.stubGlobal('fetch', vi.fn(async () => ({
    ok: true, headers: new Headers({'content-type':'application/json'}), json: async () => flagResult,
  })));
  vi.stubGlobal('IntersectionObserver', class {
    constructor(fn) { this.fn = fn; observers.push(this); }
    observe(el) { this.el = el; }
    disconnect() { this.disconnected = true; }
  });
  Object.defineProperty(navigator, 'maxTouchPoints', { value: 5, configurable: true });
  document.body.setAttribute('data-has-sufficient-content', 'true');
  document.body.innerHTML = '<main><section data-rate-reading-guide>' +
    '<h3>Title</h3><p>Answer</p>'.repeat(3) + '<div id="slot"></div></section></main>';
  node = document.getElementById('slot');
  node.getBoundingClientRect = () => geo;
  api = await import('../utils/guidePilot.js');
});
afterEach(() => {
  stop?.(); stop = null;
  cleanup();
  delete window.adsbygoogle;
  delete navigator.maxTouchPoints;
  document.querySelectorAll('script[src*="adsbygoogle"]').forEach(el => el.remove());
  for (const attr of document.body.getAttributeNames()) document.body.removeAttribute(attr);
  document.body.replaceChildren();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it('ships closed in source and on the server, with no enrollment, space or requests', () => {
  expect(JSON.parse(flag).enabled).toBe(false);
  api.startGuidePilot();
  expect(api.pilot).toBeNull();
  expect(event).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  expect(sdk()).toBeNull();
  expect(render(<GuidePlacement />).container).toBeEmptyDOMElement();
});
it.each([
  {verified:false}, {autoAdsOffVerified:false}, {slot:''}, {slot:'bad'}, {percent:100},
  {mode:'auto'}, {mode:'sponsor',sponsor:'<iframe>'},
])('fails closed on an unsafe release %j', override => {
  api.startGuidePilot({...manual, ...override});
  expect(api.pilot).toBeNull();
});
it.each(['/calculadora','/comprar-dolares','/noticias','/usdt-bolivia','/chat','/404','/#google_vignette'])(
  'rejects direct entry %s', path => {
    history.replaceState({}, '', path);
    api.startGuidePilot(manual);
    expect(api.pilot).toBeNull();
  });
it.each([[320,5],[390,0],[768,5],[1024,0],[1024,5],[1025,5],[1440,0],[1440,2]])(
  'rejects width %i with %i touch points', (w,t) => {
    vi.stubGlobal('innerWidth',w);
    Object.defineProperty(navigator,'maxTouchPoints',{value:t,configurable:true});
    api.startGuidePilot(manual);
    expect(api.pilot).toBeNull();
  });
it('requires affirmative permission and rejects a broken adapter', () => {
  for (const answer of [undefined, {}, {advertising:true}, {measurement:true}, {measurement:true, advertising:'true'}]) {
    permission = answer;
    api.startGuidePilot(manual);
    expect(api.pilot).toBeNull();
  }
  vi.stubGlobal('bbGuidePermission', () => { throw Error('unavailable'); });
  api.startGuidePilot(manual);
  expect(api.pilot).toBeNull();
});
it('assigns once, keeps affiliate variant and joins CLS and offer events in the holdout', async () => {
  crypto.getRandomValues = a => a.fill(0xffffffff);
  observe();
  api.startGuidePilot(manual);
  await intersect();
  const {trackOfferViewed,trackReferralClicked} = await import('../utils/analyticsEvents.js');
  const {trackEvent} = await import('../utils/analytics.js');
  const offer = {variant:'partner_copy', partner:'eldorado', placement:'home_converter', offer_id:'fixture'};
  trackOfferViewed(offer);
  trackReferralClicked(offer);
  trackEvent('web_vital',{metric_name:'CLS',metric_value:0.02});
  const events = event.mock.calls.map(([,name,data]) => [name,data]);
  expect(events.map(([n])=>n)).toEqual(['mb_assigned','mb_stage','offer_viewed','referral_clicked','outbound_source_clicked','web_vital']);
  for (const [n,d] of events.filter(([name]) => name !== 'outbound_source_clicked')) {
    expect(d).toMatchObject({mb_arm:'holdout',mb_doc:'test-doc',mb_lang:'en',mb_placement:'home_guide_q2'});
    if (n === 'referral_clicked') expect(d).toMatchObject(offer);
  }
  expect(fetch).not.toHaveBeenCalled();
  expect(sdk()).toBeNull();
});
it('serves only plain sponsor copy with no Google script or queue', async () => {
  flagResult.mode = 'sponsor';
  const show = observe(sponsor);
  await intersect();
  await intersect();
  expect(show).toHaveBeenCalledTimes(1);
  expect(sdk()).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it('waits until fully visible and creates one correctly sized manual unit without overlay flags', async () => {
  observe();
  await intersect({isIntersecting:false});
  await intersect({...hit, intersectionRatio:0.7});
  expect(fetch).not.toHaveBeenCalled();
  await Promise.all([intersect(),intersect()]);
  expect(sdk().src).toBe('https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3497294777171749');
  expect(sdk().async).toBe(true);
  expect(sdk().crossOrigin).toBe('anonymous');
  expect(sdk().dataset.autoAds).toBeUndefined();
  expect(sdk().dataset.overlays).toBeUndefined();
  expect(node.children.length).toBe(0);
  const push = await loaded();
  sdk().dispatchEvent(new Event('load'));
  await intersect();
  expect(node.children).toHaveLength(1);
  expect(node.firstChild.dataset.adSlot).toBe(manual.slot);
  expect(node.firstChild.style.height).toBe('100px');
  expect(node.firstChild.style.width).toBe('100%');
  expect(push).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledTimes(2);
  expect(event.mock.calls.map(c=>c[2].mb_stage).filter(Boolean)).toEqual(['reach','sdk_start','queued']);
  expect(api.observeGuide(api.pilot,node,valid,vi.fn())).toBeUndefined();
});
it.each(['loading','error','hidden','stale','missing','dialog','busy','short','covered','blocked','keyboard','thin'])(
  'blocks %s despite the early body readiness flag', async reason => {
    if (reason === 'loading') document.body.dataset.loadingState = 'true';
    if (reason === 'blocked') document.body.dataset.adsenseBlock = 'true';
    if (reason === 'error') document.body.className = 'error-boundary';
    if (reason === 'hidden') node.hidden = true;
    if (reason === 'dialog') document.body.insertAdjacentHTML('beforeend','<dialog open></dialog>');
    if (reason === 'busy') document.body.setAttribute('aria-busy','true');
    if (reason === 'short') node.getBoundingClientRect = () => ({...geo,width:200});
    if (reason === 'covered') node.getBoundingClientRect = () => ({...geo,right:350});
    if (reason === 'keyboard') document.body.appendChild(document.createElement('input')).focus();
    if (reason === 'thin') document.querySelector('p').remove();
    observe(manual, () => reason === 'stale' ? '2001-01-01' : reason === 'missing' ? null : valid());
    await intersect();
    expect(fetch).not.toHaveBeenCalled();
    expect(sdk()).toBeNull();
  });
it.each(['off','mismatch','network','preloaded','queue','navigate'])('does not start SDK on %s',async reason=>{
  if (reason === 'off') flagResult.enabled = false;
  if (reason === 'mismatch') flagResult.mode = 'sponsor';
  if (reason === 'network') fetch.mockRejectedValue(Error('offline'));
  if (reason === 'queue') window.adsbygoogle = [];
  if (reason === 'preloaded') document.body.insertAdjacentHTML('beforeend','<ins class="adsbygoogle"></ins>');
  observe();
  const pending = intersect();
  if (reason === 'navigate') history.pushState({},'', '/calculadora');
  await pending;
  expect(sdk()).toBeNull();
});
it.each(['navigate','detach','unmount','pagehide','kill','blocked','rotate','consent','error','timeout','switch'])(
  'prevents late push on %s and never retries', async reason => {
    vi.useFakeTimers();
    observe();
    await intersect();
    expect(sdk()).toBeTruthy();
    if (reason === 'navigate') history.pushState({},'', '/noticias');
    if (reason === 'detach') node.remove();
    if (reason === 'unmount') stop();
    if (reason === 'pagehide') window.dispatchEvent(new Event('pagehide'));
    if (reason === 'kill') window.dispatchEvent(new Event('bb-guide-stop'));
    if (reason === 'blocked') document.body.dataset.adsenseBlock = 'true';
    if (reason === 'rotate') vi.stubGlobal('innerWidth',844);
    if (reason === 'consent') permission.advertising = false;
    if (reason === 'error') sdk().dispatchEvent(new Event('error'));
    if (reason === 'timeout') vi.advanceTimersByTime(8500);
    if (reason === 'switch') flagResult.enabled = false;
    expect(await loaded()).not.toHaveBeenCalled();
    await intersect();
    expect(node.children.length).toBe(0);
    expect(document.querySelectorAll('script[src*="adsbygoogle"]')).toHaveLength(1);
  });
it('uses real React Strict Mode, keeps reservation and a single mount across language changes',async()=>{
  flagResult.mode = 'sponsor';
  live.startGuidePilot(sponsor);
  const view = language => <StrictMode><GuidePlacement observation={valid()} language={language} /></StrictMode>;
  const result = render(view('es'), {container:node});
  const mount = document.querySelector('[data-guide-mount]');
  expect(mount.style.minHeight).toBe('100px');
  expect(mount.closest('aside').style.paddingRight).toBe('80px');
  expect(mount.closest('aside')).toHaveTextContent('');
  mount.getBoundingClientRect = () => geo;
  await act(async () => { await intersect(); });
  expect(mount.closest('aside')).toHaveAccessibleName('Anuncios');
  result.rerender(view('en'));
  expect(document.querySelector('[data-guide-mount]')).toBe(mount);
  expect(mount.closest('aside')).toHaveAccessibleName('Advertisements');
  expect(mount.textContent).toBe('Demo');
  expect(mount.querySelector('a,button,iframe,ins')).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it('measurement mode has only the holdout, even on a low draw', async () => {
  observe({...manual, mode:'measure', slot:'', autoAdsOffVerified:false});
  expect(api.pilot.treatment).toBe(false);
  await intersect();
  expect(event.mock.calls[1][2].mb_stage).toBe('reach');
  expect(fetch).not.toHaveBeenCalled();
  expect(sdk()).toBeNull();
});

it.each(['open', 'closing', 'closed'])('understands the %s mobile menu portal',async state=>{
  document.body.insertAdjacentHTML('beforeend',
    '<button aria-controls="mobile-nav-drawer" aria-expanded="'+(state === 'open')+'"></button>'+
    '<div id="mobile-nav-drawer" class="translate-x-full" aria-modal="true" role="dialog"></div>');
  document.querySelector('#mobile-nav-drawer').getBoundingClientRect = () => ({left:state === 'closed' ? 390 : 95});
  observe();
  await intersect();
  expect(!!sdk()).toBe(state === 'closed');
});

it('never suppresses or edits links inside the paid placement', async()=>{
  node.dataset.guidePlacement = '';
  node.innerHTML = '<a href="/test">Ad fixture</a>';
  document.body.insertAdjacentHTML('beforeend','<a id="site-link" href="/">Home</a>');
  const {suppressVignetteTriggers} = await import('../utils/adsenseLoader.js');
  suppressVignetteTriggers();
  expect(document.querySelector('#site-link').dataset.googleVignette).toBe('false');
  expect(node.firstChild.dataset.googleVignette).toBeUndefined();
});

it('does not count a rejected queue push as successful or refresh the slot',async()=>{
  observe();
  await intersect();
  const push = vi.fn(() => { throw Error('blocked'); });
  await loaded(push);
  await intersect();
  expect(push).toHaveBeenCalledTimes(1);
  expect(event.mock.calls.at(-1)[2].mb_stage).toBe('unit_error');
});

it('rechecks tab visibility even when an SDK response arrives late',async()=>{
  observe();
  await intersect();
  vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  document.dispatchEvent(new Event('visibilitychange'));
  expect(await loaded()).not.toHaveBeenCalled();
});

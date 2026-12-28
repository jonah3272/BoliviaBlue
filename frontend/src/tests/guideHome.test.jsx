// @vitest-environment jsdom
// @vitest-environment-options {"url":"https://www.boliviablue.com/"}
import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { act, render, cleanup } from '@testing-library/react';
import { it, expect, vi, afterEach } from 'vitest';
import Home from '../pages/Home.jsx';
import MobileBottomNav from '../components/MobileBottomNav.jsx';
import { startGuidePilot } from '../utils/guidePilot.js';

const state = vi.hoisted(() => ({language:'es',rate:null}));
vi.mock('../contexts/LanguageContext', () => ({useLanguage:()=>({language:state.language,t:key=>key})}));
vi.mock('../contexts/RateContext', () => ({useRate:()=>({rateData:state.rate,isLoading:false,error:null})}));
vi.mock('../contexts/CurrencyContext', () => ({useCurrency:()=>({currency:'USD'})}));
vi.mock('../utils/api', () => ({fetchCardRates:async()=>null}));
vi.mock('../components/Header',()=>({default:()=>null}));
vi.mock('../components/Footer',()=>({default:()=>null}));
vi.mock('../components/PageMeta',()=>({default:()=>null}));
vi.mock('../components/Navigation',()=>({default:()=>null}));
vi.mock('../components/RateAlertForm',()=>({default:()=>null}));
vi.mock('../components/NewsletterSignup',()=>({default:()=>null}));
vi.mock('../components/RateTrioStrip',()=>({default:()=>null}));
vi.mock('../components/ShareRate',()=>({default:()=>null}));

afterEach(()=>{
  cleanup();
  delete navigator.maxTouchPoints;
  delete window.adsbygoogle;
  document.querySelector('script[src*="adsbygoogle"]')?.remove();
  vi.unstubAllGlobals();
});
it('mounts inside the real Home guide, preserves both CTA and tabs, and never refreshes on locale change',async()=>{
  const iso = new Date(Date.now()-4000).toISOString();
  state.rate = {buy:11.9,sell:12.1,updated_at_iso:iso,
    source_observation:{version:1,observed_at:iso,method:'median_of_platform_quotes',quote_asset:'USDT',fiat:'BOB',
      platforms:[{id:'binance',buy:11.9,sell:12.1}]}};
  vi.stubGlobal('innerWidth',390);
  vi.stubGlobal('innerHeight',844);
  vi.stubGlobal('crypto',{randomUUID:()=> 'fixture',getRandomValues:a=>a.fill(0)});
  vi.stubGlobal('gtag',vi.fn());
  vi.stubGlobal('bbGuidePermission',()=>({advertising:true,measurement:true}));
  vi.stubGlobal('fetch',vi.fn(async()=>Response.json({enabled:true,mode:'manual',id:'fixture'})));
  Object.defineProperty(navigator,'maxTouchPoints',{value:5,configurable:true});
  const observers = new Map();
  vi.stubGlobal('IntersectionObserver',class {
    constructor(fn){this.fn=fn;}
    observe(el){observers.set(el,this.fn);}
    disconnect(){}
  });
  startGuidePilot({mode:'manual',verified:true,autoAdsOffVerified:true,slot:'1234567890',percent:5,id:'fixture'});
  const view = () => <StrictMode><MemoryRouter><Home/><MobileBottomNav/></MemoryRouter></StrictMode>;
  const {rerender}=render(view());
  await act(async()=>{});
  const slot = document.querySelector('[data-guide-mount]');
  const tabs = document.querySelector('[data-mobile-tabs]');
  tabs.getBoundingClientRect=()=>({top:785});
  slot.getBoundingClientRect=()=>({left:12,right:298,width:286,height:100,top:300,bottom:400});
  const guide = slot.closest('[data-rate-reading-guide]');
  expect(guide.querySelectorAll('h3')[1].parentNode).toContainElement(slot);
  expect(guide.querySelectorAll('h3')).toHaveLength(3);
  expect(document.querySelector('[data-home-rate-hero]')).not.toContainElement(slot);
  expect(document.querySelector('#price-alerts')).not.toContainElement(slot);
  expect(tabs.querySelectorAll('a')).toHaveLength(4);
  const referral = () => document.querySelector('[data-referral-task] a[rel~="sponsored"]')?.href;
  expect(referral()).toBe('https://link.eldorado.io/3iEwVCXc88b');
  await act(async()=>observers.get(slot)([{isIntersecting:true,intersectionRatio:1}]));
  const script=document.querySelector('script[src*="adsbygoogle"]');
  expect(script).toBeTruthy();
  window.adsbygoogle={push:vi.fn()};
  await act(async()=>{script.dispatchEvent(new Event('load'));});
  const ins=slot.querySelector('ins');
  expect(ins).toBeTruthy();
  state.language='en';
  await act(async()=>rerender(view()));
  expect(document.querySelector('ins')).toBe(ins);
  expect(window.adsbygoogle.push).toHaveBeenCalledTimes(1);
  expect(referral()).toBe('https://link.eldorado.io/3iEwVCXc88b');
  expect(tabs.querySelector('[href*="calculadora"]')).toBeTruthy();
});

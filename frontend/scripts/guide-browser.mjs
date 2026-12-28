// Local, isolated layout smoke. Never navigate a live account or serve ads.
// Run from frontend after installing Playwright Chromium.
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { chromium } from 'playwright';

const { outputFiles } = await build({
  stdin: { resolveDir: process.cwd(), loader:'jsx', contents: `
    import { createRoot } from 'react-dom/client';
    import { StrictMode } from 'react';
    import GuidePlacement from './src/components/GuidePlacement.jsx';
    import { startGuidePilot } from './src/utils/guidePilot.js';
    import { rateReadingGuide } from './src/data/rateReadingGuide.js';
    window.gtag = () => {};
    window.bbGuidePermission = () => ({ advertising:true, measurement:true });
    Object.defineProperty(crypto, 'getRandomValues', {value: a=>a.fill(0)});
    document.body.dataset.hasSufficientContent = 'true';
    window.pushes = 0;
    window.shifts = [];
    if (PerformanceObserver.supportedEntryTypes.includes('layout-shift'))
      new PerformanceObserver(list=>window.shifts.push(...list.getEntries().filter(x=>!x.hadRecentInput).map(x=>x.value)))
        .observe({ type:'layout-shift', buffered:true });
    const language = new URLSearchParams(location.search).get('lang');
    startGuidePilot({mode:'manual',slot:'1234567890',verified:true,autoAdsOffVerified:true,percent:5,id:'fixture'});
    createRoot(document.getElementById('root')).render(<StrictMode>
      <header data-site-header="">Bolivia Blue</header>
      <main><a id="offer" href="#fixture">Referral fixture</a>
        <section data-rate-reading-guide="">
          {rateReadingGuide(language).items.map(([q,a],i)=><div key={i}>
            <h3>{q}</h3><p>{a}</p>
            {i===1 && <GuidePlacement language={language} observation={new Date().toISOString()} />}
          </div>)}
        </section>
      </main>
      <button id="fab">Alert</button><nav data-mobile-tabs="">Navigation</nav>
    </StrictMode>);
  ` },
  define: {'process.env.NODE_ENV':'"production"','import.meta.env':'{}'},
  bundle:true, write:false, jsx:'automatic', format:'iife',
});
if (process.argv.includes('--bundle-only')) {
  console.log('Fixture bundled. No browser launched.');
  process.exit(0);
}
const browser = await chromium.launch();
try {
  for (const width of [320,360,390,430,767,768,1024,1366]) for (const lang of ['es','en']) {
    const context = await browser.newContext({ viewport:{width,height:844},hasTouch:true,serviceWorkers:'block' });
    const page = await context.newPage();
    const errors = [];
    let sdk = 0;
    page.on('pageerror', e => errors.push(e.message));
    await context.route('**/*', route => {
      const u = new URL(route.request().url());
      if (u.hostname === 'www.boliviablue.com' && u.pathname === '/') return route.fulfill({
        contentType:'text/html', body:`<!doctype html><meta name="viewport" content="width=device-width">
        <style>*{box-sizing:border-box}body{margin:0}main{padding:0 12px 1100px}section{margin-top:1100px}
        header,nav{position:fixed;left:0;right:0;background:white;z-index:2}
        header{height:70px;top:0}nav{height:56px;bottom:0}
        #fab{position:fixed;right:16px;bottom:60px;width:48px;height:48px}</style><div id="root"></div>`,
      });
      if (u.hostname === 'www.boliviablue.com' && u.pathname === '/mobile-guide.json')
        return route.fulfill({json:{enabled:true,mode:'manual',id:'fixture'}});
      if (u.hostname === 'pagead2.googlesyndication.com') {
        sdk++;
        return route.fulfill({contentType:'application/javascript',
          body:'window.adsbygoogle={push(){window.pushes++; document.querySelector("ins").textContent="Offline fixture"}}'});
      }
      return route.abort();
    });
    await page.goto('https://www.boliviablue.com/?lang='+lang);
    await page.addScriptTag({content:outputFiles[0].text});
    await page.locator('h3').last().waitFor();
    assert.equal(sdk,0);
    const slot = page.locator('[data-guide-mount]');
    if (width >= 360 && width < 768) {
      const y = () => page.locator('h3').last().evaluate(e => e.getBoundingClientRect().top + scrollY);
      const before = await y();
      await page.evaluate(()=>window.shifts.length=0);
      await slot.evaluate(el=>el.scrollIntoView({block:'center'}));
      await page.waitForFunction(()=>window.pushes===1,undefined,{timeout:4000});
      await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
      assert.equal(await y(),before);
      assert.equal(await page.evaluate(()=>window.shifts.reduce((a,b)=>a+b,0)),0);
      const rect = await slot.boundingBox();
      const fab = await page.locator('#fab').boundingBox();
      assert.ok(rect.x+rect.width+16<=fab.x && rect.height===100);
      assert.equal(await page.locator('aside').getAttribute('aria-label'),lang==='es'?'Anuncios':'Advertisements');
      await page.evaluate(()=>scrollTo(0,0));
      await slot.evaluate(el=>el.scrollIntoView({block:'center'}));
      assert.equal(await page.evaluate(()=>window.pushes),1);
      assert.equal(sdk,1);
    } else {
      await page.locator('h3').last().scrollIntoViewIfNeeded();
      assert.equal(await slot.count(),0);
      assert.equal(sdk,0);
    }
    assert.deepEqual(errors,[]);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    console.log('PASS',lang,width);
    await context.close();
  }
} finally { await browser.close(); }

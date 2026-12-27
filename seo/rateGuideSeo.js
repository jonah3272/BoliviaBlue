import { currencyHtml } from './currencyHtml.js';
import { rateGuide, rateGuidePaths } from '../frontend/src/data/rateGuides.js';
export { rateGuidePaths };
const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

export function renderRateGuide(html, path, language) {
  const g = rateGuide(path, language);
  const shell = `<main class="max-w-3xl mx-auto px-4 py-8 space-y-4" data-seo-shell="${path.slice(1)}">
    <h1 class="text-3xl font-bold">${esc(g.heading)}</h1><p>${esc(g.intro)}</p>
    <h2 class="text-lg font-semibold">${esc(g.question)}</h2><p>${esc(g.answer)}</p>
    <nav class="flex flex-wrap gap-4 text-sm text-sky-700">${(g.study ? [g.study, ...g.links] : g.links).map(([href, label]) =>
      `<a class="underline" href="${esc(href)}">${esc(label)}</a>`).join('')}
      <a class="underline" href="${esc(g.translation.href)}" hreflang="${esc(g.translation.lang)}" lang="${esc(g.translation.lang)}">${esc(g.translation.label)}</a></nav>
  </main>`;
  const result = currencyHtml(html, { ...g, shell });
  if (!result.includes(shell)) throw new Error('Missing rate guide in ' + path);
  return result;
}

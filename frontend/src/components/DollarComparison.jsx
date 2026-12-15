import { comparisonStyle, dollarComparison, presetStyle } from '../utils/dollarComparison.js';

export default function DollarComparison({ rate, language, home = false }) {
  const m = dollarComparison(rate, language, home);
  if (!m) return null;
  return <section data-dollar-comparison className={comparisonStyle}>
    {m.warning && <strong className="block text-amber-800 dark:text-amber-300">{m.warning}</strong>}
    {m.board && <p className="font-semibold">{m.board}</p>}
    {m.gap && <p className="text-xs">{m.gap}</p>}
    {m.label && <h2 className="mt-2 font-semibold">{m.label}</h2>}
    <p className="tabular-nums">{m.directions}</p>
    <div className="mt-2 grid grid-cols-2 min-[440px]:grid-cols-4 gap-2">{m.presets.map(p =>
      <a className={presetStyle} key={p.href} href={p.href}>{p.label}</a>
    )}</div>
    {m.back && <a className="mt-2 inline-block underline" href={m.back.href}>{m.back.label}</a>}
  </section>;
}

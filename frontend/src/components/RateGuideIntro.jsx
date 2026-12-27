import { Link } from 'react-router-dom';

export function RateGuideIntro({ guide }) {
  return <section className="max-w-3xl mx-auto space-y-3 my-5 text-left text-gray-700 dark:text-gray-200">
    <p>{guide.intro}</p>
    <h2 className="text-lg font-semibold">{guide.question}</h2>
    <p>{guide.answer}</p>
    <nav className="flex flex-wrap gap-4 text-sm text-sky-700 dark:text-sky-300">
      {guide.study && <a className="underline" href={guide.study[0]}>{guide.study[1]}</a>}
      {guide.links.map(([href, label]) => <Link className="underline" key={href} to={href}>{label}</Link>)}
      {/* Full navigation makes the destination's URL authoritative for locale. */}
      <a className="underline" href={guide.translation.href} hrefLang={guide.translation.lang} lang={guide.translation.lang}>{guide.translation.label}</a>
    </nav>
  </section>;
}

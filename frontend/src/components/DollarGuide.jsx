import { Link } from 'react-router-dom';
import { dollarGuide } from '../data/dollarGuides.js';

export default function DollarGuide({ page, language }) {
  const guide = dollarGuide(page, language);
  const es = language === 'es';
  const href = path => path + (es ? '' : '?lang=en');
  return (
    <section className="max-w-3xl mx-auto space-y-4 text-gray-800 dark:text-gray-200">
      <h2 className="text-2xl font-bold">{guide.heading}</h2>
      {guide.items.map(([question, answer]) => (
        <div key={question}><h3 className="font-semibold">{question}</h3><p>{answer}</p></div>
      ))}
      <div className="flex flex-wrap gap-4 text-sky-700 dark:text-sky-300 underline">
        {guide.actions?.map(({href, lang, label}) => <a key={href} href={href} hrefLang={lang} lang={lang}>{label}</a>)}
        <Link to={href('/')}>{es ? 'Dólar paralelo en Bolivia hoy' : 'Bolivia parallel rate today'}</Link>
        <Link to={href('/plataformas')}>{es ? 'Plataformas y comisiones' : 'Platforms and fees'}</Link>
        <Link to={href('/acerca-de')}>{es ? 'Quién publica los datos' : 'Who publishes the rates'}</Link>
        <Link to={href('/calculadora')}>{es ? 'Calculadora' : 'Calculator'}</Link>
        <Link to={href('/datos-historicos')}>{es ? 'Datos históricos' : 'Historical data'}</Link>
        <Link to={href('/fuente-de-datos')}>{es ? 'Metodología' : 'Methodology'}</Link>
      </div>
    </section>
  );
}

import { historicalEvidenceSample } from '../data/historicalEvidenceSample.js';

export default function HistoricalEvidenceSample({ language }) {
  const sample = historicalEvidenceSample(language);
  return (
    <section id="historical-evidence-sample" aria-labelledby="historical-evidence-heading" className="rounded-xl border border-gray-200 bg-white p-4 sm:p-6 space-y-4 dark:border-gray-700 dark:bg-gray-800">
      <h2 id="historical-evidence-heading" className="text-xl font-bold">{sample.heading}</h2>
      <p>{sample.introduction}</p>
      <div className="overflow-x-auto" role="region" aria-label={sample.caption} tabIndex={0}>
        <table className="w-full text-sm text-left">
          <caption className="text-left pb-3 text-gray-600 dark:text-gray-400">{sample.caption}</caption>
          <thead><tr className="border-b border-gray-300 dark:border-gray-600">
            {[sample.dateLabel, sample.buyLabel, sample.sellLabel, sample.samplesLabel].map((label) => <th key={label} scope="col" className="p-2">{label}</th>)}
          </tr></thead>
          <tbody>{sample.rows.map((row) => <tr key={row.date} data-edition-sha256={row.sha256} className="border-b border-gray-200 dark:border-gray-700">
            <th scope="row" className="p-2 whitespace-nowrap"><a className="text-blue-600 dark:text-blue-400 underline" href={row.href}><time dateTime={row.date}>{row.date}</time></a></th>
            {[row.buyText, row.sellText, row.eligibleText].map((value, i) => <td key={i} className="p-2 tabular-nums">{value}</td>)}
          </tr>)}</tbody>
        </table>
      </div>
      <p className="text-sm text-gray-600 dark:text-gray-400">{sample.limitations}</p>
      <a className="text-blue-600 dark:text-blue-400 underline" href={sample.archiveHref}>{sample.archiveLabel}</a>
    </section>
  );
}

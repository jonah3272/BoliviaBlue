import { reportLinks } from '../data/reportLinks.js';

export default function ReportLinks({ language }) {
  return <div className="my-4 flex flex-wrap justify-center gap-4 text-sm text-blue-700 dark:text-blue-300 underline">
    {reportLinks(language).map(([href, label]) => <a key={href} href={href}>{label}</a>)}
  </div>;
}

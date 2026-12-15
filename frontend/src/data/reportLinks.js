export function reportLinks(language) {
  const es = language !== 'en';
  return [
    [es ? '/prensa#informes-diarios' : '/prensa?lang=en#informes-diarios', es ? 'Informes diarios con corte, fuentes y cita' : 'Daily snapshots, sources and citations'],
    ['https://www.boliviablue.com/prensa/informes/rss.xml', es ? 'Recibir informes por RSS' : 'Subscribe via RSS (Spanish)'],
    ['https://www.boliviablue.com/api/daily-report?view=archive', es ? 'Archivo JSON' : 'JSON archive'],
  ];
}

export function reportLinks(language) {
  const es = language !== 'en';
  return [
    [es ? '/estudios/dolar-paralelo-bolivia-diciembre-2026.html' : '/research/bolivia-blue-dollar-december-2026.html', es ? 'Estudio de diciembre · Diferencias entre plataformas' : 'December study · Price differences across platforms'],
    [es ? '/prensa#informes-diarios' : '/prensa?lang=en#informes-diarios', es ? 'Informes diarios con corte, fuentes y cita' : 'Daily snapshots, sources and citations'],
    ['https://www.boliviablue.com/prensa/informes/rss.xml', es ? 'Recibir informes por RSS' : 'Subscribe via RSS (Spanish)'],
    ['https://www.boliviablue.com/api/daily-report?view=archive', es ? 'Archivo JSON' : 'JSON archive'],
  ];
}

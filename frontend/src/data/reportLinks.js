const DECEMBER_STUDY = { es: '/estudios/dolar-paralelo-bolivia-diciembre-2026.html', en: '/research/bolivia-blue-dollar-december-2026.html' };

export function reportLinks(language) {
  const es = language !== 'en';
  return [
    [DECEMBER_STUDY[es ? 'es' : 'en'], es ? 'Estudio de diciembre · Diferencias entre plataformas' : 'December study · Price differences across platforms'],
    [es ? '/prensa#informes-diarios' : '/prensa?lang=en#informes-diarios', es ? 'Informes diarios con corte, fuentes y cita' : 'Daily snapshots, sources and citations'],
    ['https://www.boliviablue.com/prensa/informes/rss.xml', es ? 'Recibir informes por RSS' : 'Subscribe via RSS (Spanish)'],
    ['https://www.boliviablue.com/api/daily-report?view=archive', es ? 'Archivo JSON' : 'JSON archive'],
  ];
}

// Link to the distinct, dated within-platform spread dataset, not a live quote.
export function roundTripStudyLink(language) {
  const lang = language === 'en' ? 'en' : 'es';
  return {
    href: DECEMBER_STUDY[lang] + '#round-trip',
    lang,
    label: lang === 'en' ? 'Seven-day study: buying versus selling 100 USDT' : 'Estudio de siete días: compra frente a venta de 100 USDT',
  };
}

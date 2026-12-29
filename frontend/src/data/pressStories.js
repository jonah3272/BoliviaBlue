import { archiveLocalePaths } from './dailyEvidenceArchive.js';

export function pressTranslation(language, before) {
  const paths = archiveLocalePaths(before);
  return language === 'en'
    ? { href: paths.es, lang: 'es', label: 'Kit de prensa en español' }
    : { href: paths.en, lang: 'en', label: 'Press kit in English' };
}

export function pressStories(language='es', before=null) {
  const remittances = language === 'en' ? {
      title: 'How much would a family in Bolivia receive for 5,000 Mexican pesos?',
      text: 'On December 27, 2026, the highest and lowest prepayment quotes from four services differed by Bs 70.05. Only one provider quoted the reverse direction.',
      href: '/estudios/remesas-mexico-bolivia.html',
      label: 'Read the Spanish guide and see all 15 quotes'
    } : {
      title: '¿Cuánto recibe una familia en Bolivia por 5 000 pesos mexicanos?',
      text: 'El 27 de diciembre de 2026, cuatro servicios cotizaron importes con una diferencia de hasta Bs 70,05 antes del pago. Para el envío inverso solo obtuvimos cifras de un proveedor.',
      href: '/estudios/remesas-mexico-bolivia.html',
      label: 'Ver la guía y las 15 cotizaciones'
    };
  const stories = localizedStories(language, before);
  return [remittances, ...stories];
}

function localizedStories(language, before) {
  const paths = archiveLocalePaths(before);
  return language==='en' ? [
    { title:'How far apart were three USDT quotes?', text:'Bolivia Blue found a typical gap of Bs 8.20 to buy and Bs 9.75 to sell 100 USDT across Binance, El Dorado and Bybit. The study covers 3,916 observations on 11 days from December 7–20, 2026, with equal weight per day. December 14–16 are missing. These are differences between quotes, not guaranteed savings.', href:'/research/bolivia-blue-dollar-december-2026.html', label:'Read the study' },
    { title:'A daily reference with auditable sources', text:'Use a completed-day report with the fixed Binance, El Dorado and Bybit basket. Each dated edition links its chart, exact observations and methodology. Check coverage and any corrections before citing a trend.', href:paths.en+'#informes-diarios', label:'Daily reports and evidence' },
    { title:'What does paying by QR or card really cost?', text:'Compare the same BOB purchase using the QR app’s final quote or stated rate and fees, alongside the card reference or the reader’s own rate. The input assumptions stay visible.', href:'/comparar-qr-tarjeta?lang=en', label:'QR and card calculator' },
    { title:'Cash prices and the digital reference are different', text:'Start with the national P2P reference, request a dated physical-cash quote in Santa Cruz, then compare the net amount after fees. A directory contact is not a verified cash price.', href:'/dolar-blue-santa-cruz?lang=en', label:'Santa Cruz cash comparison' },
  ] : [
    { title:'¿Cuánto variaba el precio de USDT entre plataformas?', text:'Según Bolivia Blue, la diferencia típica entre Binance, El Dorado y Bybit fue de Bs 8,20 al comprar 100 USDT y Bs 9,75 al venderlos. El estudio ponderó por igual 11 días con 3.916 lecturas del 7 al 20 de diciembre de 2026. Faltan los días 14 al 16. La diferencia entre ofertas no garantiza un ahorro.', href:'/estudios/dolar-paralelo-bolivia-diciembre-2026.html', label:'Ver el estudio' },
    { title:'Una referencia diaria con fuentes auditables', text:'Usá un informe de día completo con la canasta fija Binance, El Dorado y Bybit. Cada edición fechada enlaza su gráfico, observaciones exactas y metodología. Revisá cobertura y correcciones antes de citar una tendencia.', href:paths.es+'#informes-diarios', label:'Informes diarios y evidencia' },
    { title:'¿Cuánto cuesta realmente pagar por QR o tarjeta?', text:'Compará la misma compra en Bs con el total final de la app QR o su tasa y comisiones, junto con la referencia de tarjeta o la tasa que ingrese el lector. Los supuestos quedan visibles.', href:'/comparar-qr-tarjeta', label:'Comparador QR y tarjeta' },
    { title:'Efectivo y referencia digital no son el mismo precio', text:'Partí de la referencia nacional P2P, pedí una oferta fechada de billetes en Santa Cruz y compará el monto neto después de cargos. Un contacto del directorio no acredita una cotización.', href:'/dolar-blue-santa-cruz', label:'Comparar efectivo en Santa Cruz' },
  ];
}

export function renderPressStories(language='es', before=null) {
  const en = language === 'en';
  const other = pressTranslation(language, before);
  const attr = href => href.replaceAll('&', '&amp;');
  return `<section data-press-stories class="rounded-2xl border border-sky-200 p-6 space-y-5">
    <h2 class="text-2xl font-bold">${en?'Resources for your next story':'Recursos para tu próxima nota'}</h2>
    <a href="${attr(other.href)}" hreflang="${other.lang}" lang="${other.lang}" class="underline">${other.label}</a>
    ${pressStories(language, before).map(p=>`<article><h3 class="text-lg font-semibold">${p.title}</h3><p>${p.text}</p><a href="${attr(p.href)}">${p.label} →</a></article>`).join('')}
    <p>${en?'Free editorial use. Attribution is welcome; there is no required link or paid placement.':'Uso editorial gratuito. Agradecemos la atribución; no exigimos enlaces ni ubicaciones pagadas.'}</p>
  </section>`;
}

import { cashLink } from './cashQuote.js';
import { roundTripStudyLink } from './reportLinks.js';
// Static editorial answers shared by the built documents and React.
// Never put a live price or a guessed publication date here.
const guides = {
  '/noticias': {
    es: {
      heading: 'Noticias del dólar en Bolivia',
      title: 'Noticias del Dólar y Tipo de Cambio en Bolivia',
      description: 'Leé noticias económicas de Bolivia y contrastá el dólar paralelo con el valor del BCB y las cotizaciones P2P de la misma fecha.',
      intro: 'Usá la hora de publicación de cada noticia para buscar la cotización del mismo día en el gráfico. Los titulares enlazan a las fuentes originales.',
      question: '¿Qué dólar menciona la noticia?',
      answer: 'El valor referencial del BCB, un precio en efectivo y una oferta de USDT pueden diferir. Para comparar dos cifras, verificá la hora, la moneda y si la persona compra o vende.',
      links: [['/', 'Dólar blue hoy en Bolivia'], ['/dolar-blue-hoy', 'Gráfico por fecha'], ['/comparacion', 'Paralelo y oficial'], ['/datos-historicos', 'Datos históricos'], ['/fuente-de-datos', 'Metodología']],
    },
    en: {
      heading: 'Bolivia blue dollar news',
      title: 'Bolivia blue dollar news | Exchange rates and market coverage',
      description: 'Read Bolivian currency news and check the blue dollar rate on the day of each story. Compare cash quotes, P2P offers and the central bank reference.',
      intro: 'Headlines link to the original reporting, often in Spanish. Use the chart to check the rate on the publication date before comparing it with today’s quote.',
      question: 'Which dollar rate does the headline mean?',
      answer: 'Dólar paralelo can refer to a cash quote or a digital market price. Bolivia Blue tracks P2P offers for USDT in bolivianos. Check the time and the buy or sell side before comparing an offer with the central bank reference.',
      links: [['/', 'Blue dollar rate in Bolivia today'], ['/dolar-blue-hoy', 'Chart by date'], ['/comparacion', 'Parallel vs. official rate'], ['/datos-historicos', 'Historical data'], ['/fuente-de-datos', 'How the rate is calculated']],
    },
  },
  '/usdt-bolivia': {
    es: {
      heading: 'USDT en Bolivia',
      title: 'USDT en Bolivia',
      description: 'Cómo convertir USDT a bolivianos y distinguir lo que pagás al comprar de lo que recibís al vender. Incluye ejemplos para 1, 10 y 100 USDT.',
      intro: 'La cotización USDT/BOB indica cuántos bolivianos corresponden a un USDT. En Bolivia Blue, Compra muestra lo que pagás por adquirir USDT y Venta lo que recibís al venderlos.',
      question: '¿Cómo se calcula el monto en bolivianos?',
      answer: 'Si vendés 100 USDT, recibís 100 × Venta menos la comisión en bolivianos. Si comprás 100 USDT, pagás 100 × Compra más la comisión en bolivianos. El precio de un dólar en efectivo puede variar.',
      links: [['/', 'Dólar blue hoy en Bolivia'], ['/cotiza-dolar-paralelo', 'Comparar comisiones'], ['/binance-p2p-bolivia', 'Leer una oferta P2P']],
    },
    en: {
      heading: 'USDT in Bolivia',
      title: 'USDT in Bolivia | Convert USDT to bolivianos',
      description: 'Convert USDT to BOB and distinguish what you pay from what you receive. See examples for 1, 10 and 100 USDT and account for fees.',
      intro: 'The USDT/BOB quote shows how many bolivianos one USDT trades for. On Bolivia Blue, Buy shows what you pay to acquire USDT and Sell shows what you receive when you sell it.',
      question: 'How do I calculate the total in bolivianos?',
      answer: 'Selling 100 USDT? You receive 100 × Sell minus any fee in bolivianos. Buying 100 USDT? You pay 100 × Buy plus any fee in bolivianos. Cash dollar prices can differ.',
      links: [['/', 'Bolivia blue dollar rate today'], ['/cotiza-dolar-paralelo', 'Compare fees'], ['/binance-p2p-bolivia', 'Read a P2P offer']],
    },
  },
  '/binance-p2p-bolivia': {
    es: {
      heading: 'Binance P2P Bolivia',
      title: 'Binance P2P Bolivia',
      description: 'Cómo comparar ofertas de USDT en bolivianos por monto y método de pago. Consultá las diferencias observadas entre Binance, El Dorado y Bybit.',
      intro: 'Para comparar una oferta de Binance P2P con la referencia del dólar paralelo en Bolivia, usá el mismo lado de la operación, el mismo monto en USDT y el mismo método de pago. Revisá si el monto está dentro de los límites del anuncio.',
      question: '¿Cuánto variaron las ofertas entre plataformas?',
      answer: 'Del 7 al 20 de diciembre de 2026 comparamos Binance, El Dorado y Bybit. En los 11 días con datos, la mediana de la diferencia diaria entre los extremos por 100 USDT fue de Bs 8,20 en compra y Bs 9,75 en venta. Son diferencias históricas entre anuncios, antes de comisiones.',
      study: ['/estudios/dolar-paralelo-bolivia-diciembre-2026.html', 'Ver el estudio y descargar los datos'],
      links: [['/', 'Dólar paralelo hoy'], ['/usdt-bolivia', 'Convertir USDT a bolivianos'], ['/fuente-de-datos', 'Fuentes y método']],
    },
    en: {
      heading: 'Binance P2P in Bolivia',
      title: 'Binance P2P in Bolivia | Compare USDT offers in BOB',
      description: 'Compare USDT offers in bolivianos by amount and payment method. See observed differences across Binance, El Dorado and Bybit.',
      intro: 'To compare a Binance P2P offer with Bolivia’s blue dollar reference, match the side of the trade, USDT amount and payment method. Check that your amount falls within the limits on the listing.',
      question: 'How much did quotes differ across platforms?',
      answer: 'We compared Binance, El Dorado and Bybit from December 7 to 20, 2026. Across the 11 days with data, the median daily gap between the highest and lowest quotes per 100 USDT was Bs 8.20 to buy and Bs 9.75 to sell. These historical differences reflect advertised prices before fees.',
      study: ['/research/bolivia-blue-dollar-december-2026.html', 'Read the study and download the data'],
      links: [['/', 'Bolivia blue dollar rate today'], ['/usdt-bolivia', 'Convert USDT to BOB'], ['/fuente-de-datos', 'Sources and methodology']],
    },
  },
  '/que-es-dolar-blue': {
    es: {
      heading: '¿Qué es el dólar blue en Bolivia?',
      title: 'Qué es el dólar blue en Bolivia y qué precio mirar',
      description: 'Qué significa dólar paralelo en Bolivia y qué referencia usar para cambiar billetes, pagar con tarjeta o comparar USDT en bolivianos.',
      intro: 'El dólar blue es el precio del dólar en el mercado paralelo. En Bolivia podés encontrar precios distintos para un billete, una compra con tarjeta y una operación digital, incluso a la misma hora.',
      question: '¿Qué precio sirve para tu operación?',
      answer: 'Si llevás billetes, pedí el monto neto que te entregarán por ellos. Para una compra con tarjeta, revisá el cargo final de tu banco. La referencia digital de Bolivia Blue mide ofertas de USDT en bolivianos y puede diferir de ambos.',
      links: [['/', 'Dólar blue hoy en Bolivia'], ['/comparacion', 'Brecha frente al BCB'], ['/efectivo-o-tarjeta-bolivia', 'Efectivo o tarjeta'], ['/usdt-bolivia', 'USDT en bolivianos']],
    },
    en: {
      heading: 'What is the blue dollar in Bolivia?',
      title: 'Blue dollar in Bolivia explained | Cash, cards and USDT',
      description: 'What Bolivia’s parallel dollar means, which rate applies to cash or card purchases and how to read the USDT to boliviano reference.',
      intro: 'The blue dollar is the price of a US dollar on Bolivia’s parallel market. A cash exchange desk, a card payment and a digital trade can all give you different amounts of bolivianos at the same time.',
      question: 'Which rate applies to your money?',
      answer: 'For banknotes, ask how many bolivianos you will receive after fees. For a card purchase, check the final charge from your issuer. Bolivia Blue tracks digital offers for USDT in bolivianos. A cash desk or bank may quote a different price.',
      links: [['/', 'Bolivia blue dollar rate today'], ['/comparacion', 'Compare with the BCB rate'], ['/efectivo-o-tarjeta-bolivia', 'Cash or card in Bolivia'], ['/usdt-bolivia', 'USDT to BOB']],
    },
  },
  '/comparacion': {
    es: {
      heading: 'Dólar blue vs. dólar oficial en Bolivia',
      title: 'Dólar blue vs. oficial en Bolivia | Brecha en Bs y %',
      description: 'Compará la referencia digital USDT/BOB con el valor del BCB. Consultá la diferencia en bolivianos y en porcentaje y cómo se calcula.',
      intro: 'La brecha indica cuánto se separa el punto medio de las ofertas P2P del valor de referencia del Banco Central de Bolivia. Una brecha positiva significa que la referencia digital es más alta.',
      question: '¿Cómo se calcula la brecha cambiaria?',
      answer: 'Sumamos compra y venta P2P y dividimos entre dos. A ese promedio le restamos la referencia del BCB. Para obtener el porcentaje, dividimos la diferencia entre el valor del BCB y multiplicamos por 100. Un guion indica que falta una lectura comparable.',
      links: [['/', 'Compra y venta del dólar paralelo'], ['/dolar-blue-hoy', 'Gráfico del dólar blue'], ['/fuente-de-datos', 'Fuentes y método']],
    },
    en: {
      heading: 'Bolivia’s blue dollar vs. the official exchange rate',
      title: 'Bolivia blue dollar vs. official USD rate | Gap in Bs and %',
      description: 'Compare Bolivia’s USDT/BOB reference with the central bank’s dollar rate. See how the difference in bolivianos and the percentage gap are calculated.',
      intro: 'The gap measures how far the midpoint of P2P buy and sell offers sits above or below the Bolivian central bank’s dollar reference. A positive number means the digital reference is higher.',
      question: 'How is the exchange rate gap calculated?',
      answer: 'Average the P2P buy and sell quotes, then subtract the central bank reference. Divide that difference by the central bank reference and multiply by 100 for the percentage gap. A dash means a comparable reading is missing.',
      links: [['/', 'Bolivia blue dollar rate today'], ['/dolar-blue-hoy', 'Blue dollar chart'], ['/fuente-de-datos', 'Sources and calculation']],
    },
  },
  '/bancos': {
    es: {
      heading: 'Límites de tarjetas en Bolivia para compras internacionales',
      title: 'Límites de bancos en Bolivia | Archivo de enero de 2025',
      description: 'Cómo consultar el límite vigente de tu tarjeta para compras internacionales. Tabla histórica de bancos bolivianos del 11 de enero de 2025.',
      intro: 'La tabla conserva los datos del 11 de enero de 2025. Los montos y las restricciones son históricos. Confirmá las condiciones actuales con tu banco antes de pagar.',
      question: '¿Qué conviene preguntarle al banco?',
      answer: 'Indicá el país, la moneda, el monto y si vas a pagar en línea o en persona. Pedí el saldo disponible para esa compra, la fecha de renovación del límite y el costo total con comisiones.',
      links: [['/efectivo-o-tarjeta-bolivia', 'Comparar efectivo y tarjeta'], ['/comparar-qr-tarjeta', 'Comparar QR y tarjeta'], ['/', 'Ver el dólar hoy']],
    },
    en: {
      heading: 'International purchase limits on Bolivian bank cards',
      title: 'Bolivian bank card limits | January 2025 archive',
      description: 'Check what to ask your card issuer before an international payment. Historical Bolivian bank comparison from January 11, 2025.',
      intro: 'The table records limits and restrictions from January 11, 2025. Treat these figures as historical. Confirm the current terms with your bank before paying.',
      question: 'What should you ask your bank?',
      answer: 'Specify the country, currency, amount and whether you will pay online or in person. Ask how much of your limit remains for that purchase, when it resets and what the total cost will be after fees.',
      links: [['/efectivo-o-tarjeta-bolivia', 'Cash or card in Bolivia'], ['/comparar-qr-tarjeta', 'Compare QR and card'], ['/', 'Check today’s dollar rate']],
    },
  },
};
export const rateGuidePaths = Object.keys(guides);
export function rateGuide(path, language) {
  const en = language === 'en';
  const guide = guides[path][en ? 'en' : 'es'];
  const study = path === '/usdt-bolivia' ? roundTripStudyLink(language) : null;
  const links = guide.links.map(([href, label]) => [href + (en ? '?lang=en' : ''), label]);
  if (path === '/que-es-dolar-blue') {
    const { href, label } = cashLink(language);
    links.push([href, label]);
  }
  return { ...guide, path, language: en ? 'en' : 'es',
    translation: { href: path + (en ? '' : '?lang=en'), lang: en ? 'es' : 'en', label: en ? 'Leer en español' : 'Read in English' },
    ...(study ? { study: [study.href, study.label] } : {}),
    links };
}

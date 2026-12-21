// Static editorial answers shared by the built documents and React.
// Never put a live price or a guessed publication date here.
const guides = {
  '/que-es-dolar-blue': {
    es: {
      heading: '¿Qué es el dólar blue en Bolivia?',
      title: 'Qué es el dólar blue en Bolivia y qué precio mirar',
      description: 'Qué significa dólar paralelo en Bolivia y qué referencia usar para cambiar billetes, pagar con tarjeta o comparar USDT en bolivianos.',
      intro: 'El dólar blue es el precio del dólar en el mercado paralelo. En Bolivia podés encontrar precios distintos para un billete, una compra con tarjeta y una operación digital, incluso a la misma hora.',
      question: '¿Qué precio sirve para tu operación?',
      answer: 'Si llevás billetes, pedí el monto neto que te entregarán por ellos. Para una compra con tarjeta, revisá el cargo final de tu banco. La referencia digital de Bolivia Blue mide ofertas de USDT en bolivianos y puede diferir de ambos.',
      links: [['/', 'Dólar blue hoy en Bolivia'], ['/comparacion', 'Brecha frente al BCB'], ['/efectivo-o-tarjeta-bolivia', 'Efectivo o tarjeta']],
    },
    en: {
      heading: 'What is the blue dollar in Bolivia?',
      title: 'Blue dollar in Bolivia explained | Cash, cards and USDT',
      description: 'What Bolivia’s parallel dollar means, which rate applies to cash or card purchases and how to read the USDT to boliviano reference.',
      intro: 'The blue dollar is the price of a US dollar on Bolivia’s parallel market. A cash exchange desk, a card payment and a digital trade can all give you different amounts of bolivianos at the same time.',
      question: 'Which rate applies to your money?',
      answer: 'For banknotes, ask how many bolivianos you will receive after fees. For a card purchase, check the final charge from your issuer. Bolivia Blue tracks digital offers for USDT in bolivianos. A cash desk or bank may quote a different price.',
      links: [['/', 'Bolivia blue dollar rate today'], ['/comparacion', 'Compare with the BCB rate'], ['/efectivo-o-tarjeta-bolivia', 'Cash or card in Bolivia']],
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
  return { ...guide, path, language: en ? 'en' : 'es',
    links: guide.links.map(([href, label]) => [href + (en ? '?lang=en' : ''), label]) };
}

import { roundTripStudyLink } from './reportLinks.js';
export function dollarGuide(page, language) {
  const es = language !== 'en';
  if (page === 'cotiza') return es ? {
    heading: 'Cómo comparar dos ofertas de dólar paralelo',
    actions: [roundTripStudyLink('es'), { href: '/cotiza-dolar-paralelo?lang=en', lang: 'en', label: 'Read in English' }],
    items: [
      ['¿Vas a comprar USDT?', 'Dividí los bolivianos que vas a pagar, incluidas las comisiones, entre los USDT que vas a recibir. Para el mismo monto y método de pago, el costo más bajo por USDT te conviene más.'],
      ['¿Vas a vender USDT?', 'Dividí los bolivianos que te quedan después de comisiones entre los USDT que entregás. Compará cuánto recibís por unidad.'],
      ['¿Cuánto cambia el precio con una comisión?', 'Ejemplo hipotético. Si pagás Bs 1.200 por 100 USDT más Bs 12 de comisión, el costo efectivo es Bs 12,12 por USDT. Sin comisión sería Bs 12,00.'],
      ['¿Cuándo conviene pagar una comisión fija?', 'Ejemplo de compra. La oferta A cobra Bs 12 por USDT más Bs 12 fijos. La B cobra Bs 12,05 sin comisión. Por 100 USDT pagarías Bs 1.212 con A o Bs 1.205 con B. A los 240 USDT empatan. Por encima de ese monto, A cuesta menos si los precios se mantienen.'],
      ['¿Y si necesitás billetes?', 'Pedí una cotización de efectivo por separado. Una oferta digital en USDT y la referencia del BCB no garantizan el precio de un dólar físico.'],
    ],
  } : {
    heading: 'How to compare two parallel dollar quotes',
    actions: [roundTripStudyLink('en'), { href: '/cotiza-dolar-paralelo', lang: 'es', label: 'Leer en español' }],
    items: [
      ['Buying USDT?', 'Divide your total cost in bolivianos, including fees, by the USDT you receive. For the same amount and payment method, a lower cost per USDT is better.'],
      ['Selling USDT?', 'Divide the bolivianos you receive after fees by the USDT you give up. Compare the net proceeds per unit.'],
      ['What does a fee change?', 'For example, paying Bs 1,200 for 100 USDT plus a Bs 12 fee brings the effective cost to Bs 12.12 per USDT. Without the fee it would be Bs 12.00.'],
      ['When is a fixed fee worth paying?', 'Example purchase. Offer A costs Bs 12 per USDT plus a Bs 12 fee. Offer B costs Bs 12.05 with no fee. Buying 100 USDT costs Bs 1,212 with A or Bs 1,205 with B. The offers tie at 240 USDT. Above that, A costs less if both prices hold.'],
      ['Need banknotes?', 'Ask for a separate cash quote. Neither digital USDT offers nor the BCB reference guarantee a price for physical dollars.'],
    ],
  };
  return es ? {
    heading: 'Cómo leer la evolución del dólar blue',
    items: [
      ['¿Subió o bajó hoy?', 'En el gráfico, compará la misma serie al inicio y al final del período. La diferencia entre compra y venta en una sola lectura no indica cuánto se movió el precio.'],
      ['¿Qué pasa si faltan lecturas?', 'El primer y el último dato disponible pueden cubrir solo parte del día. Revisá la hora de Bolivia y los intervalos antes de interpretar un máximo o un mínimo.'],
      ['¿Cómo comparo dos días completos?', 'En el historial, elegí las fechas y compará la misma medida en ambos días. Una lectura puntual de hoy puede diferir de la mediana de todo el día anterior.'],
    ],
  } : {
    heading: 'How to read the blue dollar chart',
    items: [
      ['Did the rate rise or fall today?', 'Compare the same series at the start and end of the period. The gap between buy and sell in a single reading does not measure price movement.'],
      ['What if readings are missing?', 'The first and last observations may cover only part of the day. Check Bolivia time and gaps in the data before interpreting a high or low.'],
      ['How can I compare two complete days?', 'Choose dates in the historical data and compare the same measure for both days. A single reading today can differ from the median for the entire previous day.'],
    ],
  };
}

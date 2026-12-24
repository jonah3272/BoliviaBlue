/** Route-specific explanations, shared by the crawl shell and mounted brand landing page. */
export function bolivianBlueGuide(language = 'es') {
  return language === 'en' ? {
    actions: [
      { href: '/bolivian-blue', lang: 'es', label: 'Leer en español' },
      { href: '/usdt-bolivia?lang=en', lang: 'en', label: 'Convert USDT to bolivianos' },
    ],
    heading: 'Understanding the Bolivian Blue exchange rate',
    items: [
      ['What is a blue dollar?', 'In Bolivia, “blue dollar” means the dollar price quoted outside official exchange channels. The amount depends on how you exchange money. This page tracks digital USDT offers in bolivianos, so a cash dealer may quote a different price.'],
      ['Which offer pays more after fees?', 'Suppose you sell 100 USDT. At Bs 10.00 with a Bs 20 fee you receive Bs 980. At Bs 9.90 with no fee you receive Bs 990. The lower quoted rate leaves you Bs 10 more. These figures illustrate the math and are not current quotes.'],
      ['How is the Bolivian Blue reference calculated?', 'The collector takes available platform references for USDT/BOB and calculates the median separately for buy and sell. A median summarizes the collected quotes, not every offer or completed transaction in Bolivia. Coverage can change between observations. Only contributions saved with the exact record can establish which platforms contributed to that reading; a missing breakdown does not mean zero platforms were queried.'],
      ['How does it differ from the official exchange rate?', 'The official reference and this P2P reference describe different markets and should not be treated as interchangeable. Do not assume a fixed official rate or a constant percentage gap. For a comparison, retain each value’s source and observation time. A difference between the two does not establish the cash, bank, remittance or card rate available to you.'],
      ['How should I read buy and sell?', 'The values are quoted in bolivianos (BOB) per US-dollar proxy. Buy and sell refer to different sides of the quoted market; confirm the platform’s trade direction before using a value. An amount multiplied by a reference is only an estimate. It is not a promise of proceeds, and does not include fees, payment-method restrictions, order limits or available liquidity. The calculator can help explore amounts without treating them as executable offers.'],
      ['How often is Bolivian Blue updated?', 'Updates are attempted periodically and may be delayed. The observation time belongs to the received record, not the time you opened this page. An older reading can remain visible and is labelled stale when the available age or status establishes that. If the timestamp is missing or invalid, the time is shown as unavailable. Neither reloading the page nor a working chart proves that the latest observation is fresh.'],
      ['What can the historical chart tell me?', 'The chart provides earlier recorded references, not a forecast or a guarantee of an obtainable exchange rate. Compare timestamps, units and source coverage before interpreting changes. Historical records without source details cannot establish a same-method market trend. For a citation, preserve the observation time, the P2P USDT/BOB qualification and the page link. The history and methodology pages provide further context.'],
    ],
  } : {
    actions: [
      { href: '/bolivian-blue?lang=en', lang: 'en', label: 'Read in English' },
      { href: '/usdt-bolivia', lang: 'es', label: 'Convertir USDT a bolivianos' },
    ],
    heading: 'Cómo interpretar el tipo de cambio Bolivian Blue',
    items: [
      ['¿Qué significa dólar blue?', 'En Bolivia se llama dólar blue o paralelo al precio del dólar fuera de los canales oficiales. El monto depende de cómo cambiás tu dinero. Aquí seguimos ofertas digitales de USDT en bolivianos. Una casa de cambio puede ofrecer otro precio por billetes.'],
      ['¿Qué oferta conviene después de comisiones?', 'Si vendés 100 USDT a Bs 10,00 y pagás Bs 20 de comisión, recibís Bs 980. A Bs 9,90 sin comisión, recibís Bs 990. La oferta con el precio más bajo te deja Bs 10 más. Los valores son ilustrativos.'],
      ['¿Cómo se calcula la referencia Bolivian Blue?', 'El recolector toma las referencias disponibles por plataforma para USDT/BOB y calcula la mediana por separado para compra y venta. La mediana resume las cotizaciones recopiladas, no todas las ofertas ni las operaciones realizadas en Bolivia. La cobertura puede cambiar entre lecturas. Solo los aportes guardados con el registro exacto permiten establecer qué plataformas contribuyeron a esa lectura; la falta de desglose no significa que se consultaron cero plataformas.'],
      ['¿En qué se diferencia del tipo de cambio oficial?', 'La referencia oficial y esta referencia P2P describen mercados distintos y no son intercambiables. No se debe asumir una tasa oficial fija ni una brecha porcentual constante. Para comparar, conservá la fuente y la hora de observación de cada valor. Una diferencia entre ambos no determina la tasa de efectivo, bancaria, de remesas o de tarjeta disponible para vos.'],
      ['¿Cómo leer la compra y la venta?', 'Los valores se expresan en bolivianos (BOB) por dólar de referencia. Compra y venta corresponden a lados distintos del mercado cotizado; confirmá el sentido de la operación en la plataforma antes de usar un valor. Multiplicar un monto por la referencia solo produce una estimación. No garantiza lo que recibirás ni incluye comisiones, restricciones del método de pago, límites o liquidez disponible. La calculadora permite explorar montos sin presentarlos como ofertas ejecutables.'],
      ['¿Con qué frecuencia se actualiza el Bolivian Blue?', 'Se intentan actualizaciones periódicas y puede haber demoras. La hora de observación corresponde al registro recibido, no a la hora de abrir esta página. Una lectura anterior puede seguir visible y se identifica como desactualizada cuando su antigüedad o estado disponible lo establece. Si falta una hora válida, se indica que no está disponible. Recargar la página o ver un gráfico funcionando no demuestra que la última lectura sea reciente.'],
      ['¿Qué permite ver el gráfico histórico?', 'El gráfico muestra referencias registradas anteriormente, no un pronóstico ni una garantía de una tasa disponible para operar. Compará horas, unidades y cobertura de fuentes antes de interpretar cambios. Los registros históricos sin fuentes no acreditan una tendencia de mercado con metodología comparable. Para citar una lectura, conservá la hora, la aclaración P2P USDT/BOB y el enlace de la página. El historial y la metodología aportan más contexto.'],
    ],
  };
}

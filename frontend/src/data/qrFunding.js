// Instructions are shared with the pre-JavaScript payment comparison.
export function qrFunding(language) {
  const es = language === 'es';
  return {
    title: es ? 'Cómo pagar un QR en Bolivia con dólares o euros' : 'How to pay by QR in Bolivia with dollars or euros',
    intro: es
      ? 'El comercio cobra en bolivianos. Tu app te muestra cuánto descuenta de tu saldo antes de pagar. Si estás en caja sin saldo, preguntá si aceptan tarjeta o efectivo.'
      : 'The merchant gets bolivianos. Your wallet shows what it will deduct before you pay. Already at the register without a funded wallet? Ask “¿Aceptan tarjeta o efectivo?” for card or cash.',
    question: es ? '¿Qué tenés disponible?' : 'What do you have available?',
    routes: [
      {
        id: 'ach', bank: true,
        label: es ? 'Banco de EE. UU.' : 'US bank account',
        text: es
          ? 'Calculá de 1 a 3 días hábiles. Tras verificar tu identidad, buscá Cuentas → Dólares → ACH en Takenos. Desde tu banco de EE. UU., usá esos datos para una transferencia ACH. Revisá costos, titular y límites antes de enviar. Esperá a que se acredite el saldo.'
          : 'Allow 1–3 business days. After identity verification, look for Cuentas → Dólares → ACH in Takenos. Use those details to set up an ACH transfer at your US bank. Check fees, account owner and limits before sending. Wait for funds to arrive.',
      },
      {
        id: 'international', bank: true,
        label: es ? 'USD por SWIFT' : 'USD via SWIFT',
        text: es
          ? 'Si tu banco solo envía USD por SWIFT, consultá los datos para SWIFT en la app y sumá todos los cargos antes de transferir. No uses los datos ACH. Para una compra chica los costos fijos pueden superar el ahorro. Compará con pagar directamente con tarjeta.'
          : 'If your bank sends USD by SWIFT, look for SWIFT receiving details in the app and check all transfer fees first. Do not use ACH details. Fixed fees can outweigh the savings on small purchases. Compare paying by card directly.',
      },
      {
        id: 'sepa', bank: true,
        label: es ? 'Euros por SEPA' : 'Euros via SEPA',
        text: es
          ? 'En Takenos, verificá tu identidad y consultá el IBAN de tu cuenta en euros. Desde un banco compatible, elegí SEPA en EUR. Revisá titular, costos y límites. Al procesar la transferencia, Takenos convierte EUR a dólares digitales. Al pagar, revisá también el cambio de dólares a Bs. Son dos conversiones.'
          : 'Verify your identity and look up your euro account’s IBAN in Takenos. At a participating bank, choose SEPA in EUR. Check the recipient, fees and limits. Takenos converts euros to digital dollars when it processes the transfer. Check the second conversion from dollars to BOB when you scan.',
      },
      {
        id: 'card',
        label: es ? 'Solo tarjeta' : 'Card only',
        text: es
          ? 'Esta guía requiere saldo en la app. Escanear con la cámara del celular no carga tu tarjeta extranjera. Si ya estás en caja, preguntá si aceptan tarjeta o efectivo. No cuentes con una transferencia inmediata.'
          : 'This route needs a funded wallet. Scanning with your phone camera will not charge your foreign card. If you are already at checkout, ask “¿Aceptan tarjeta o efectivo?” That means “Do you accept cards or cash?” A bank transfer may take days.',
      },
      {
        id: 'balance',
        label: es ? 'Saldo en Takenos' : 'Takenos balance',
        text: es
          ? 'Si el saldo disponible alcanza, pasá al escaneo. Si usás otra billetera, comprobá que permita pagos QR en Bolivia. Los pasos pueden variar.'
          : 'If your available balance covers the payment, go straight to scanning. For a different wallet, check that it supports Bolivian QR payments. The steps may differ.',
      },
      {
        id: 'wallet',
        label: es ? 'El Dorado o Airtm' : 'El Dorado or Airtm',
        text: es
          ? 'Si ya tenés saldo en una cuenta verificada, buscá Pago con QR en El Dorado o Pagos → Pagos QR en Airtm. Escaneá el QR del comercio. Verificá destinatario, monto en Bs, comisiones y débito total antes de confirmar una sola vez. Guardá el comprobante.'
          : 'Already have a funded, verified account? In El Dorado open Pago con QR. In Airtm use Payments → QR Payments. Scan the merchant’s code. Check the recipient, BOB price, fees and total debit before confirming once. Keep the receipt.',
      },
    ],
    steps: es ? [
      'Con conexión a internet, abrí Pago QR en Takenos, permití el acceso a la cámara y escaneá el QR del comercio.',
      'Si el monto está en blanco, ingresá el precio en bolivianos (BOB). Si ya aparece, verificá que coincida con la cuenta.',
      'Revisá el destinatario y el total en dólares antes de confirmar. La cotización puede cambiar. Si los datos coinciden y aceptás el costo, confirmá una vez y guardá el comprobante.',
    ] : [
      'Connect to the internet. Open Pago QR in Takenos, allow camera access and scan the merchant’s code.',
      'If the amount is blank, enter the price in bolivianos (BOB). If it is filled in, check it against the bill.',
      'Check the recipient and the total in dollars before you confirm. The quote can change. If the details match and you accept the cost, confirm once and keep the receipt.',
    ],
    note: es
      ? 'Pagar y cobrar son operaciones distintas. Takenos exige documento o pasaporte boliviano para cobrar o depositar BOB por QR de cobro. Revisá la disponibilidad para tu cuenta.'
      : 'Paying and receiving are different. Takenos requires a Bolivian ID or passport to receive or deposit BOB via a collection QR. Check availability for your account.',
    sources: [
      [es ? 'Requisitos' : 'Eligibility', 'https://help.takenos.com/en/articles/9745376-en-que-paises-esta-disponible-takenos'],
      [es ? 'Cómo enviar por ACH' : 'ACH setup', 'https://help.takenos.com/en/articles/9667773-como-puedo-recibir-dolares-desde-una-cuenta-bancaria-de-estados-unidos-via-ach'],
      [es ? 'Costos y plazos' : 'Transfer fees and timing', 'https://help.takenos.com/en/articles/9670273-cuanto-cuesta-recibir-fondos-en-takenos'],
      [es ? 'Pago QR' : 'QR payment steps', 'https://help.takenos.com/en/articles/13130164-como-hago-un-pago-qr-en-bolivia'],
      [es ? 'Transferencias SEPA' : 'SEPA transfers', 'https://help.takenos.com/en/articles/12946969-terminos-y-condiciones-depositos-en-euros-eur'],
      [es ? 'Cambio de EUR a USD' : 'EUR conversion', 'https://help.takenos.com/en/articles/10824118-como-puedo-ver-la-tasa-de-conversion-de-euros-a-usd'],
      ['El Dorado QR', 'https://eldorado.io/en/blog/pago-con-qr-el-dorado'],
      ['Airtm QR', es ? 'https://www.airtm.com/es/soluciones/pagos-qr/pagos-qr-en-bolivia/' : 'https://www.airtm.com/en/solutions/qr-payments/qr-payments-in-bolivia/'],
    ],
  };
}

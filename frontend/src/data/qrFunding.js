// Instructions are shared with the pre-JavaScript payment comparison.
export function qrFunding(language) {
  const es = language === 'es';
  return {
    title: es ? 'Cómo pagar un QR boliviano con dólares' : 'How to pay a Bolivian QR code with US dollars',
    intro: es
      ? 'El QR identifica a quién le pagás. Con una billetera compatible como Takenos, usás tu saldo en dólares y el comercio cobra en bolivianos. No necesitás comprar USDT ni cambiar billetes antes.'
      : 'The QR code tells your wallet who to pay. With a compatible app such as Takenos, you spend a dollar balance and the merchant gets bolivianos. You can skip buying USDT or exchanging cash.',
    question: es ? '¿Dónde tenés los dólares?' : 'Where are your dollars now?',
    routes: [
      {
        id: 'ach',
        label: es ? 'Banco de EE. UU.' : 'US bank account',
        text: es
          ? 'Verificá tu identidad y comprobá que puedas activar Cuentas → Dólares → ACH en Takenos. Copiá los datos de esa cuenta en tu banco de EE. UU. para enviar una transferencia ACH. Verificá los datos y costos antes de enviarla. Calculá de 1 a 3 días hábiles y esperá a que aparezca el saldo.'
          : 'Verify your identity and check that you can activate Cuentas → Dólares → ACH in Takenos. In your US bank, set up an ACH transfer using those account details. Check the details and fees before sending. Allow 1–3 business days and wait for the balance to appear.',
      },
      {
        id: 'international',
        label: es ? 'Banco fuera de EE. UU.' : 'Bank outside the US',
        text: es
          ? 'Si tu banco solo envía USD por SWIFT, consultá los datos para SWIFT en la app y sumá todos los cargos antes de transferir. No uses los datos ACH. Para una compra chica los costos fijos pueden superar el ahorro. Compará con pagar directamente con tarjeta.'
          : 'If your bank sends USD by SWIFT, look for SWIFT receiving details in the app and check all transfer fees first. Do not use ACH details. Fixed fees can outweigh the savings on small purchases. Compare paying by card directly.',
      },
      {
        id: 'card',
        label: es ? 'Solo tarjeta' : 'Only a credit or debit card',
        text: es
          ? 'Esta guía requiere saldo en la app. Escanear con la cámara del celular no carga tu tarjeta extranjera. Si ya estás en caja, preguntá si aceptan tarjeta o efectivo. No cuentes con una transferencia inmediata.'
          : 'This route needs a funded wallet. Scanning with your phone camera will not charge your foreign card. If you are already at checkout, ask “¿Aceptan tarjeta o efectivo?” That means “Do you accept cards or cash?” A bank transfer may take days.',
      },
      {
        id: 'balance',
        label: es ? 'Saldo en Takenos' : 'Money already in Takenos',
        text: es
          ? 'Si el saldo disponible alcanza, pasá al escaneo. Si usás otra billetera, comprobá que permita pagos QR en Bolivia. Los pasos pueden variar.'
          : 'If your available balance covers the payment, go straight to scanning. For a different wallet, check that it supports Bolivian QR payments. The steps may differ.',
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
    ],
  };
}

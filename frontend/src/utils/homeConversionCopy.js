/** Copy only: the homepage keeps its existing buy-side calculation. */
export function homeConversionCopy(language = 'es') {
  return language === 'es' ? {
    sale: 'Vender 100 USDT: recibirías ≈',
    prefix: 'Comprar 100 USDT: pagarías ≈',
    note: 'Referencia P2P USDT/BOB, antes de comisiones; no es una cotización de dólares en efectivo.',
  } : {
    sale: 'Sell 100 USDT: you would receive ≈',
    prefix: 'Buy 100 USDT: you would pay ≈',
    note: 'USDT/BOB P2P reference, before fees; not a quote for cash dollars.',
  };
}

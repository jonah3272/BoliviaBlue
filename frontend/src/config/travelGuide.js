/** Traveler money guide — Spanish + English URLs for tourist SERPs. */
export const TRAVEL_GUIDE_ES = '/guia-dinero-bolivia';
export const TRAVEL_GUIDE_EN = '/bolivia-money-guide';

export function travelGuidePath(language = 'es') {
  return language === 'en' ? TRAVEL_GUIDE_EN : TRAVEL_GUIDE_ES;
}

/** One localized discovery model for the initial HTML and interactive pages. */
export function travelGuideTeaserCopy(language = 'es') {
  const en = language === 'en';
  return {
    href: travelGuidePath(language),
    eyebrow: en ? 'Travelers' : 'Viajeros',
    heading: en ? 'Bolivia money guide (2026)' : 'Guía de dinero para Bolivia (2026)',
    description: en ? 'Compare two cash offers and save the Spanish question to show offline.' : 'Compará dos ofertas de cambio y guardá la pregunta para usarla sin conexión.',
    label: en ? 'Read the Bolivia money guide' : 'Leer la guía de dinero para Bolivia',
  };
}

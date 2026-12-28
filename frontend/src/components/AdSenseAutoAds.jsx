import { useEffect } from 'react';
import { pauseMobileAutoAds } from '../utils/adsenseLoader.js';

// Legacy desktop diagnostic only. main.jsx owns scheduling. SDK presence
// cannot tell us which formats are enabled in the AdSense dashboard.
export default function AdSenseAutoAds() {
  useEffect(() => {
    if (!pauseMobileAutoAds() && window.adsbygoogle) console.debug('[AdSense] SDK present');
  }, []);
  return null;
}

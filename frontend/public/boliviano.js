(() => {
  const panel = document.getElementById('converter');
  if (panel) {
    const pair = document.getElementById('pair');
    const amount = document.getElementById('amount');
    const fee = document.getElementById('fee');
    const output = panel.querySelector('output');
    const formatter = new Intl.NumberFormat(document.documentElement.lang, {
      minimumFractionDigits: 2, maximumFractionDigits: 4
    });
    const convert = () => {
      const { buy, sell } = pair.options[pair.selectedIndex].dataset;
      const gross = buy ? amount.valueAsNumber / Number(buy) : amount.valueAsNumber * Number(sell);
      const net = gross * (1 - fee.valueAsNumber / 100);
      output.value = amount.validity.valid && fee.validity.valid && Number.isFinite(net)
        ? formatter.format(net) + ' ' + pair.value : '—';
    };
    panel.addEventListener('input', convert);
    panel.hidden = false;
    convert();
  }

  // Use the site's existing analytics property. Converter inputs stay in the browser.
  if (location.hostname !== 'www.boliviablue.com') return;
  const tag = document.createElement('script');
  tag.async = true;
  tag.src = 'https://www.googletagmanager.com/gtag/js?id=G-WRN4D234F2';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', 'G-WRN4D234F2', { page_location: location.href, language: document.documentElement.lang });
  document.head.appendChild(tag);
})();

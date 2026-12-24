const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');

function checkDataset(value) {
  if (!value || typeof value !== 'object') return;
  if ([].concat(value['@type']).includes('Dataset')) {
    const length = typeof value.description === 'string' ? value.description.trim().length : 0;
    if (!value.name?.trim() || length < 50 || length > 5000) {
      throw new Error('Dataset requires a name and a description of 50–5000 characters');
    }
  }
  Object.values(value).forEach(checkDataset);
}

function checkHtml(html, source) {
  const scripts = JSDOM.fragment(html).querySelectorAll('script[type="application/ld+json" i]');
  scripts.forEach((script, index) => {
    try {
      checkDataset(JSON.parse(script.textContent));
    } catch (error) {
      throw new Error(source + ' JSON-LD #' + (index + 1) + ': ' + error.message);
    }
  });
  return scripts.length;
}

if (require.main === module) {
  const dist = path.resolve(__dirname, '../dist');
  const pages = fs.readdirSync(dist, { recursive: true }).filter(file => file.endsWith('.html'));
  let count = 0;
  for (const file of pages) {
    count += checkHtml(fs.readFileSync(path.join(dist, file), 'utf8'), file);
  }
  if (!count) throw new Error('No JSON-LD found in build');
  console.log('Checked ' + count + ' JSON-LD blocks across ' + pages.length + ' HTML files');
}

module.exports = { checkHtml };

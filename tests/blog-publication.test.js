import { test } from 'node:test';
import assert from 'node:assert/strict';
import middleware from '../middleware.js';
import { isDiscoverableBlogArticle } from '../frontend/src/data/reviewedRetrospectives.js';

const removed = [
  'zz-quarantined-porque-slug-a0aa1cbc', 'zz-quarantined-slug-takeover-30df6242',
  'zz132-quarantined-rodrigo-paz-impacto-mercado-cambiario', 'zz83-infinity-published',
  'pentest-probe-item-2026', 'zz80-regression-probe', 'zz88-emptyslot-test-1797530392430',
  'zz87-slot-test-1797529573187', 'verificacion-seguridad-cuenta',
  'evidence-p2p-2026-12-12-v2', 'evidence-p2p-2026-02-01-v2', 'evidence-p2p-2026-12-12-v1-quarantine',
];
test('reserved rows stay out of discovery and return Gone before any article lookup', async () => {
  for (const slug of removed) {
    assert.equal(isDiscoverableBlogArticle({ slug }), false);
    for (const method of ['GET', 'HEAD']) {
      for (const suffix of ['', '/?lang=en']) {
        const res = await middleware(new Request('https://www.boliviablue.com/blog/' + slug + suffix, { method }));
        assert.equal(res.status, 410);
        assert.match(res.headers.get('x-robots-tag'), /noindex/);
        assert.doesNotMatch(await res.text(), /ld\+json|script/);
      }
    }
  }
  assert.equal(isDiscoverableBlogArticle({slug:'por-que-se-llama-dolar-blue-origen'}), true);
});

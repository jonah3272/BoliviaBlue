// Reserved records must never become public articles, including direct requests.
// Daily evidence has a separate verified renderer under /prensa/informes.
export function isReservedBlogSlug(slug) {
  return typeof slug !== 'string' || !slug.trim() ||
    /^(?:zz(?:\d+|-)|pentest-|security-test-|test-probe-|evidence-p2p-|verificacion-seguridad-cuenta$)|(?:^|-)quarantined?(?:-|$)/i.test(slug.trim());
}

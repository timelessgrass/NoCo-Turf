/** Confirmed HTTP 404 sources, checked with two plain GETs on 2026-12-10.
 * Preserve their dated attribution; render it without a dead public link.
 * Access-restricted or temporarily unavailable sources are not on this list.
 */
const unavailable = new Set(
[
  "https://cogy-p-001.sitecorecontenthub.cloud/api/public/content/131d971ab9564764b86d4ab2b50679d7?v=2d52460e",
  "https://www.johnstownco.gov/689/New-Lawn-Permit",
  "https://www.johnstownco.gov/m/faq?cat=37",
  "https://www.iii.org/sites/default/files/docs/pdf/HO3_sample.pdf",
  "https://content.ces.ncsu.edu/dogs-and-turfgrass-interactions",
  "https://www.johnstownco.gov/Faq.aspx?QID=240",
  "https://www.berthoudfire.org/larimer-county-burn-restrictions",
  "https://www.buffalocreekhoa.com/_files/ugd/393016_c765f78371fa41c08df663199318a09e.pdf",
  "https://www.healthychildren.org/English/safety-prevention/at-play/Pages/Trampolines-What-You-Need-to-Know.aspx",
  "https://www.johnstownco.gov/Faq.aspx?TID=37",
  "https://longmontcolorado.gov/wp-content/uploads/2026/01/Parks-Development-Design-Standards_2026-01.pdf"
]);

/** @param {string} url */
function key(url) {
  const parsed = new URL(url);
  parsed.hash = '';
  return parsed.href.replace(/\/$/, '');
}
const unavailableKeys = new Set([...unavailable].map(key));

/** @param {string} url @returns {string | undefined} */
export function sourceHref(url) {
  return unavailableKeys.has(key(url)) ? undefined : url;
}

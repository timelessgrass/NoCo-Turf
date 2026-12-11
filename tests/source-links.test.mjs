import test from 'node:test';
import assert from 'node:assert/strict';
import { sourceHref } from '../src/lib/source-links.mjs';

test('a confirmed unavailable source keeps its attribution without a live link, including a page fragment', () => {
  assert.equal(sourceHref('https://www.iii.org/sites/default/files/docs/pdf/HO3_sample.pdf'), undefined);
  assert.equal(sourceHref('https://www.iii.org/sites/default/files/docs/pdf/HO3_sample.pdf#page=3'), undefined);
});

test('a verified replacement and an access-restricted source remain linkable', () => {
  const current = 'https://www.johnstownco.gov/DocumentCenter/View/2348/2026-Johnstown-Watering-Schedule-Downloadable-PDF';
  const restricted = 'https://www.windsorco.gov/1222/Efficiency';
  assert.equal(sourceHref(current), current);
  assert.equal(sourceHref(restricted), restricted);
});

test('an unavailable source does not disable other pages on the same publisher', () => {
  const publisher = 'https://www.iii.org/';
  assert.equal(sourceHref(publisher), publisher);
});

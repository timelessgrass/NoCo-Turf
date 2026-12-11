#!/usr/bin/env node
/**
 * Prints `due=true|false` and `slugs=` for the weekly publication workflow.
 * Offline selection catches unlogged posts since the journal began; without a
 * journal it retains the last-seven-days window. No build or dependencies.
 * --verify-live also checks eligible posts in the latest journal date batch,
 * regardless of age, because the journal commit may precede a failed deploy.
 * A verified quiet week triggers no build. Historical batches are not fetched.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const args = process.argv.slice(2);
const verifyLive = args.includes('--verify-live');
const today = args.find((arg) => arg !== '--verify-live') || new Intl.DateTimeFormat('en-CA', {
  timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit',
}).format(new Date());
const start = new Date(`${today}T12:00:00Z`);
start.setUTCDate(start.getUTCDate() - 6);
const recentStart = start.toISOString().slice(0, 10);
const journalPath = 'blog/PUBLISHED.md';
const journal = existsSync(journalPath) ? readFileSync(journalPath, 'utf8') : '';
const entries = [...journal.matchAll(/^(\d{4}-\d{2}-\d{2})\s+([a-z0-9-]+)\s*$/gm)];
const logged = new Set(entries.map((entry) => entry[2]));
const journalDates = entries.map((entry) => entry[1]).sort();
const firstPublished = journalDates[0];
const latestPublished = journalDates.at(-1);
const latestBatch = new Set(entries.filter((entry) => entry[1] === latestPublished).map((entry) => entry[2]));
const from = firstPublished && firstPublished < recentStart ? firstPublished : recentStart;
const eligible = [];

const dir = 'src/content/guides';
for (const file of readdirSync(dir).filter((f) => f.endsWith('.md'))) {
  const head = (readFileSync(join(dir, file), 'utf-8').match(/^---\n([\s\S]*?)\n---/) || [])[1] || '';
  const status = (head.match(/^status:\s*['"]?([a-z]+)/m) || [])[1];
  const date = (head.match(/^published:\s*['"]?(\d{4}-\d{2}-\d{2})/m) || [])[1];
  const id = file.replace(/\.md$/, '');
  if (status === 'published' && date && date <= today) eligible.push({ date, id });
}

const due = eligible.filter(({ date, id }) => date >= from && !logged.has(id));
if (verifyLive) {
  const origin = process.env.PUBLICATION_SITE_ORIGIN || 'https://www.nocoturf.com';
  for (const post of eligible.filter(({ id }) => latestBatch.has(id))) {
    const url = new URL(`/guides/${post.id}/`, origin);
    url.searchParams.set('publication_check', String(Date.now()));
    let response;
    try {
      response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(10000) });
      await response.body?.cancel();
    } catch (error) {
      throw new Error(`Publication check failed for ${url.origin}${url.pathname}: ${error.message}`, { cause: error });
    }
    if (response.status === 200) {
      console.error(`Verified live: ${url.pathname}`);
    } else if ([301, 302, 303, 307, 308, 404, 410].includes(response.status)) {
      // Missing Timeless paths redirect to its blog hub. A redirect is not a live article.
      console.error(`Retry publication: ${url.pathname} returned HTTP ${response.status}`);
      due.push(post);
    } else {
      throw new Error(`Publication check failed for ${url.origin}${url.pathname}: HTTP ${response.status}`);
    }
  }
}
due.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
console.log(due.length ? `Due ${from}..${today}:\n  ${due.map((d) => `${d.date} ${d.id}`).join('\n  ')}` : `Nothing due ${from}..${today}.`);
console.log(`due=${due.length > 0}`);
console.log(`slugs=${due.map((d) => d.id).join(' ')}`);

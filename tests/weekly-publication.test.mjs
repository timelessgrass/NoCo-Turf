import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../scripts/post-due.mjs', import.meta.url));

function duePosts(journal) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'noco-weekly-'));
  try {
    fs.mkdirSync(path.join(root, 'src/content/guides'), { recursive: true });
    fs.mkdirSync(path.join(root, 'blog'));
    if (journal !== null) fs.writeFileSync(path.join(root, 'blog/PUBLISHED.md'), journal);
    for (const [slug, date, status] of [
      ['legacy-guide', '2026-09-12', 'published'],
      ['already-published', '2026-11-09', 'published'],
      ['missed-post', '2026-11-16', 'published'],
      ['current-post', '2026-12-07', 'published'],
      ['future-post', '2026-12-14', 'published'],
      ['draft-post', '2026-12-07', 'draft'],
    ]) {
      fs.writeFileSync(path.join(root, 'src/content/guides', `${slug}.md`), `---\nstatus: ${status}\npublished: '${date}'\n---\nArticle\n`);
    }
    const result = spawnSync(process.execPath, [script, '2026-12-10'], { cwd: root, encoding: 'utf8' });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('weekly publication catches missed posts after the first logged publication', () => {
  const result = duePosts('# Published\n2026-11-09 already-published\n');
  assert.match(result, /slugs=missed-post current-post\n/);
});

test('weekly publication skips articles already logged and future or draft posts', () => {
  const result = duePosts('2026-11-09 already-published\n2026-11-16 missed-post\n2026-12-07 current-post\n');
  assert.match(result, /due=false\nslugs=\n/);
});

test('first weekly publication retains the seven-day window without a journal', () => {
  assert.match(duePosts(null), /slugs=current-post\n/);
});

const publicationLayout = "guides";

// The journal is committed before the hosting build finishes. Verify recovery
// through a real HTTP server, including a failed attempt older than a week.
import { createServer } from 'node:http';
import { spawn as spawnPublication } from 'node:child_process';

async function livePublication(status, options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'publication-live-'));
  const requests = [];
  const server = createServer((req, res) => {
    const slug = new URL(req.url, 'http://fixture.invalid').pathname.split('/').filter(Boolean).at(-1);
    requests.push(slug);
    const code = typeof status === 'number' ? status : status[slug] ?? 200;
    if (code >= 300 && code < 400) res.setHeader('Location', '/blog/');
    res.writeHead(code, { 'Content-Type': 'text/html' });
    res.end(code === 200 ? '<h1>A published article</h1>' : 'Unavailable');
  });
  try {
    fs.mkdirSync(path.join(root, 'blog'), { recursive: true });
    const rows = [['older-post', '2026-11-09', 'published'], ['failed-post', '2026-11-16', 'published'], ['future-post', '2026-12-14', 'published']];
    if (publicationLayout !== 'batch') rows.push(['draft-post', '2026-11-16', 'draft']);
    if (options.unlogged) rows.push(['unlogged-post', '2026-11-23', 'published']);
    if (options.second) rows.push(['second-post', '2026-11-16', 'published']);
    if (publicationLayout === 'batch') {
      fs.mkdirSync(path.join(root, 'src/data'), { recursive: true });
      fs.writeFileSync(path.join(root, 'src/data/blog-1.ts'), rows.map(([slug, date]) => `{ slug: '${slug}', publish: '${date}' }`).join('\n'));
    } else {
      const folder = path.join(root, 'src/content', publicationLayout);
      fs.mkdirSync(folder, { recursive: true });
      for (const [slug, date, state] of rows) fs.writeFileSync(path.join(folder, `${slug}.md`), `---\nstatus: ${state}\npublished: '${date}'\n---\nArticle\n`);
    }
    let journal = '2026-11-09 older-post\n2026-11-16 failed-post\n2026-11-16 future-post\n2026-11-16 draft-post\n';
    if (options.second) journal += '2026-11-16 second-post\n';
    fs.writeFileSync(path.join(root, 'blog/PUBLISHED.md'), journal);
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    const origin = `http://127.0.0.1:${server.address().port}`;
    if (options.disconnect) await new Promise(resolve => server.close(resolve));
    const result = await new Promise((resolve, reject) => {
      const dateAndFlag = options.flagFirst ? ['--verify-live', '2026-12-10'] : ['2026-12-10', '--verify-live'];
      const child = spawnPublication(process.execPath, [script, ...dateAndFlag], { cwd: root, env: { ...process.env, PUBLICATION_SITE_ORIGIN: origin } });
      let stdout = '', stderr = '';
      child.stdout.on('data', data => { stdout += data; });
      child.stderr.on('data', data => { stderr += data; });
      child.on('error', reject);
      child.on('close', code => resolve({ code, stdout, stderr }));
    });
    return { ...result, requests };
  } finally {
    if (server.listening) await new Promise(resolve => server.close(resolve));
    fs.rmSync(root, { recursive: true, force: true });
  }
}

test('a logged but missing latest batch retries even after more than seven days', async () => {
  const r = await livePublication(404);
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /due=true\nslugs=failed-post\n/);
  assert.deepEqual(r.requests, ['failed-post']);
});

test('a verified latest batch is quiet and historical, draft and future posts are not fetched', async () => {
  const r = await livePublication(200, { flagFirst: true });
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /due=false\nslugs=\n/);
  assert.deepEqual(r.requests, ['failed-post']);
});

test('a redirect to the blog hub is a missing article, never a successful publication', async () => {
  const r = await livePublication(302);
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /slugs=failed-post\n/);
  assert.deepEqual(r.requests, ['failed-post']);
});

for (const status of [403, 429, 503]) {
  test(`HTTP ${status} fails verification rather than declaring a successful quiet week`, async () => {
    const r = await livePublication(status);
    assert.notEqual(r.code, 0);
    assert.match(r.stderr, new RegExp(`HTTP ${status}`));
    assert.doesNotMatch(r.stdout, /due=false/);
  });
}

test('a network failure fails verification explicitly', async () => {
  const r = await livePublication(200, { disconnect: true });
  assert.notEqual(r.code, 0);
  assert.match(r.stderr, /Publication check failed/);
  assert.doesNotMatch(r.stdout, /due=false/);
});

test('retry posts and unlogged due posts are selected together in publication order', async () => {
  const r = await livePublication(404, { unlogged: true });
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /slugs=failed-post unlogged-post\n/);
});

test('a partial latest batch retries only its missing article', async () => {
  const r = await livePublication({ 'failed-post': 200, 'second-post': 410 }, { second: true });
  assert.equal(r.code, 0, r.stderr);
  assert.match(r.stdout, /slugs=second-post\n/);
  assert.deepEqual(r.requests.sort(), ['failed-post', 'second-post']);
});

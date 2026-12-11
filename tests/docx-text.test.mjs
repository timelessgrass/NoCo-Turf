import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { docxText } from '../scripts/docx-text.mjs';

test('source verification reads a DOCX quote across styled runs and paragraphs', () => {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'noco-docx-fixture-'));
  try {
    fs.mkdirSync(path.join(directory, 'word'));
    fs.writeFileSync(path.join(directory, 'word/document.xml'),
      '<w:document><w:body><w:p><w:r><w:t>Live plant </w:t></w:r><w:r><w:rPr/><w:t>cover must reach 50%.</w:t></w:r></w:p><w:p><w:r><w:t>A permit is required.</w:t></w:r></w:p></w:body></w:document>');
    execFileSync('zip', ['-q', 'fixture.docx', 'word/document.xml'], { cwd: directory });
    const text = docxText(fs.readFileSync(path.join(directory, 'fixture.docx')));
    assert.equal(text.trim(), 'Live plant cover must reach 50%. A permit is required.');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
});

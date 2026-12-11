import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

/** Read Word document text so the source checker can verify the published quote. */
export function docxText(body) {
  const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'noco-source-docx-'));
  const file = path.join(directory, 'source.docx');
  try {
    fs.writeFileSync(file, body);
    const xml = execFileSync('unzip', ['-p', file, 'word/document.xml'], {
      maxBuffer: 16 * 1024 * 1024,
    }).toString();
    return xml.replace(/<\/w:p>|<w:br\b[^>]*\/>|<w:tab\b[^>]*\/>/g, ' ')
      .replace(/<[^>]+>/g, '');
  } finally {
    fs.rmSync(directory, { recursive: true, force: true });
  }
}

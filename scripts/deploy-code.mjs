#!/usr/bin/env node
// Builds the exact text that goes into the Apps Script editor.
//
// The repo keeps a placeholder for the spreadsheet id, because the id must
// never be committed. The deployed project always carries the real id, so
// every deploy has to substitute it — forgetting this once took the whole
// TEST backend down (every doPost threw because SPREADSHEET_ID was the
// placeholder text).
//
// Usage:
//   SHEET_ID=<the target project's spreadsheet id> node scripts/deploy-code.mjs > /tmp/deploy.gs
//
// Use the TEST sheet id when deploying the test project, and the PRODUCTION
// sheet id when deploying production. Never put either id in this repo.
import { readFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const dir = join(here, '..', 'apps-script');

// Marker order matters: it is the order the files are concatenated in.
const FILES = [
  'Code.gs', 'Archive.gs', 'AuditLog.gs', 'Contact.gs', 'Contests2.gs',
  'GuardReq.gs', 'Lessons.gs', 'Page.gs', 'Schedule.gs', 'SrvAtt.gs',
];

const sheetId = process.env.SHEET_ID;
if (!sheetId) {
  console.error('SHEET_ID is required (the target project\'s spreadsheet id). Nothing was built.');
  process.exit(1);
}
if (!/^[A-Za-z0-9_-]{20,}$/.test(sheetId)) {
  console.error('SHEET_ID does not look like a spreadsheet id.');
  process.exit(1);
}

const present = new Set(readdirSync(dir).filter((f) => f.endsWith('.gs')));
const missing = FILES.filter((f) => !present.has(f));
if (missing.length) {
  console.error('missing files: ' + missing.join(', '));
  process.exit(1);
}

const parts = FILES.map((f) => {
  let text = readFileSync(join(dir, f), 'utf8').replace(/\r/g, '').replace(/\n+$/, '');
  text = text.replace(/'SHEET_ID_HERE'/g, `'${sheetId}'`);
  return `// ===== ${f} =====\n${text}`;
});

const out = parts.join('\n\n');
if (out.includes('SHEET_ID_HERE')) {
  console.error('placeholder still present after substitution — refusing to build');
  process.exit(1);
}
process.stdout.write(out + '\n');

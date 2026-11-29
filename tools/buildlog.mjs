/**
 * Writes src/data/buildlog.json from the git history, for "The Making Of" edit.
 * Only ever grows the file: a shallow clone (like on some CI) never shrinks the log.
 *   node tools/buildlog.mjs
 */
import { execSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const OUT = new URL('../src/data/buildlog.json', import.meta.url);
let old = [];
try { old = JSON.parse(readFileSync(OUT, 'utf8')); } catch { /* first run */ }
let log = '';
try { log = execSync('git log --no-merges --date=short --shortstat "--format=@@%h|%ad|%s"', { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }); } catch { process.exit(0); }
const rows = log.split('@@').filter(Boolean).map((b) => {
  const [head, ...rest] = b.trim().split('\n');
  const [hash, date, ...msg] = head.split('|');
  const st = rest.join(' ');
  const n = (re) => Number((st.match(re) || [])[1] || 0);
  return { hash, date, msg: msg.join('|').trim(), files: n(/(\d+) files? changed/), add: n(/(\d+) insertions?/), del: n(/(\d+) deletions?/) };
}).filter((r) => r.hash && !/^Merge /.test(r.msg));
if (rows.length >= old.length) { writeFileSync(OUT, `${JSON.stringify(rows.reverse(), null, 1)}\n`); console.log(`buildlog: ${rows.length} commits`); }
else console.log(`buildlog: kept ${old.length} commits (git has only ${rows.length} here)`);

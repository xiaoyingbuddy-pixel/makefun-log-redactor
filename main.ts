// Mask API keys, email addresses and card numbers in a log, in the brief's order.
// Patterns are ASCII-only, so the file is read and written as latin1: one byte is one char,
// every byte that is not a match passes through untouched, and no UTF-8 decode/encode is paid.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const KEYS = /(sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const CARDS = /\b(?:\d{4}[- ]?){3}\d{4}\b/g;

const isLetter = (c: number) => (c >= 65 && c <= 90) || (c >= 97 && c <= 122);
const isLocal = (c: number) =>
  isLetter(c) || (c >= 48 && c <= 57) || c === 46 || c === 95 || c === 37 || c === 43 || c === 45;
const isDomain = (c: number) => isLetter(c) || (c >= 48 && c <= 57) || c === 46 || c === 45;

// Leftmost, greedy match of /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, done by hand:
// the regex engine re-tests every position of a 2 MB log, while an '@' indexOf loop visits
// only the '@'s. Same matches, same bytes replaced.
function maskEmails(s: string): string {
  const n = s.length;
  let out = '';
  let last = 0;
  let i = 0;
  while (i < n) {
    const at = s.indexOf('@', i);
    if (at < 0) break;
    let st = at;
    while (st > last && isLocal(s.charCodeAt(st - 1))) st--;
    if (st === at) {
      i = at + 1;
      continue;
    }
    let e = at + 1;
    while (e < n && isDomain(s.charCodeAt(e))) e++;
    let q = e - 2;
    while (q >= at + 2 && !(s.charCodeAt(q) === 46 && isLetter(s.charCodeAt(q + 1)) && isLetter(s.charCodeAt(q + 2)))) q--;
    if (q < at + 2) {
      i = at + 1;
      continue;
    }
    let end = q + 3;
    while (end < n && isLetter(s.charCodeAt(end))) end++;
    out += s.slice(last, st) + '[EMAIL]';
    last = end;
    i = end;
  }
  return last === 0 ? s : out + s.slice(last);
}

const name = readdirSync(inDir).find((f) => f.endsWith('.in'))!;
const text = readFileSync(`${inDir}/${name}`).toString('latin1');
const clean = maskEmails(text.replace(KEYS, '[KEY]')).replace(CARDS, '[CARD]');
writeFileSync(`${outDir}/${name.slice(0, -3)}.out`, Buffer.from(clean, 'latin1'));

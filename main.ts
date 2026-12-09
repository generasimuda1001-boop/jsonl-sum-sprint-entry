// JSON Lines Sum Sprint entry (Node 22, standard library only).
//
// Reads the single case file in the input directory (/input/<id>.in, or $MAKEFUN_INPUT_DIR),
// and writes <id>.out to the output directory (/output, or $MAKEFUN_OUTPUT_DIR): one line with
// the sum of the integer `amount` fields and the number of lines that carry one.
//
// Method: the field key is always the plain bytes "amount", so the scan searches each line for
// that exact byte pattern with the buffer's native search, then validates the hit is a real key:
// in valid JSON a quote inside a string is always escaped, so an unescaped "amount" preceded
// (past spaces) by { or , and followed (past spaces) by : is the field — lookalike keys and
// string contents cannot produce such a hit. The value is read digit by digit; a token with a
// fraction or exponent point is not an integer and counts for nothing. Each amount fits in a
// safe integer, but the sum need not: the running total is kept in a Number and flushed into a
// BigInt before any addition that could pass the exact-integer limit, so the printed sum is
// always exact.

import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SAFE = 9007199254740991; // 2^53 - 1: every amount and every kept partial sum stays within this.
const PAT = Buffer.from('"amount"');

function solve(buf: Buffer): string {
  let big = 0n;
  let acc = 0;
  let count = 0;
  const n = buf.length;
  let lineStart = 0;

  while (lineStart <= n) {
    let lineEnd = buf.indexOf(0x0a, lineStart);
    if (lineEnd === -1) lineEnd = n;

    let hit = buf.indexOf(PAT, lineStart);
    while (hit !== -1 && hit + 8 <= lineEnd) {
      // The opening quote must be unescaped: no backslash directly before it.
      if (hit > lineStart && buf[hit - 1] === 0x5c) {
        hit = buf.indexOf(PAT, hit + 1);
        continue;
      }
      // Before the quote, past spaces, must stand { or , — a key position.
      let j = hit - 1;
      while (j >= lineStart && buf[j] === 0x20) j--;
      if (j < lineStart || (buf[j] !== 0x7b && buf[j] !== 0x2c)) {
        hit = buf.indexOf(PAT, hit + 1);
        continue;
      }
      // After the closing quote, past spaces, must stand a colon.
      let k = hit + 8;
      while (k < lineEnd && buf[k] === 0x20) k++;
      if (k >= lineEnd || buf[k] !== 0x3a) {
        hit = buf.indexOf(PAT, hit + 1);
        continue;
      }
      // The field is found (no key appears twice in a line): read its value.
      k++;
      while (k < lineEnd && buf[k] === 0x20) k++;
      if (k < lineEnd && (buf[k] === 0x2d || (buf[k] >= 0x30 && buf[k] <= 0x39))) {
        let neg = false;
        if (buf[k] === 0x2d) {
          neg = true;
          k++;
        }
        let value = 0;
        let digits = 0;
        while (k < lineEnd && buf[k] >= 0x30 && buf[k] <= 0x39) {
          value = value * 10 + (buf[k] - 0x30);
          digits++;
          k++;
        }
        // An integer token ends here; a fraction or exponent marker means it is not an integer.
        const marker = k < lineEnd ? buf[k]! : -1;
        const integer = digits > 0 && marker !== 0x2e && marker !== 0x65 && marker !== 0x45;
        const ended = k >= lineEnd || marker === 0x2c || marker === 0x7d || marker === 0x20;
        if (integer && ended) {
          if (neg) value = -value;
          if (acc !== 0 && Math.abs(value) > SAFE - Math.abs(acc)) {
            big += BigInt(acc);
            acc = 0;
          }
          acc += value;
          count++;
        }
      }
      break; // the field was found, integer or not: the line is decided
    }

    if (lineEnd === n) break;
    lineStart = lineEnd + 1;
  }

  return `${big + BigInt(acc)} ${count}\n`;
}

const inName = readdirSync(inputDir).find((f) => f.endsWith('.in'));
if (inName === undefined) throw new Error(`no .in file in ${inputDir}`);
const buf = readFileSync(join(inputDir, inName));
mkdirSync(outputDir, { recursive: true });
writeFileSync(join(outputDir, inName.replace(/\.in$/, '.out')), solve(buf));

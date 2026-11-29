// Entry program for the make.fun "Boost make.fun's newest posts on X" bounty.
//
// The entry itself is the posts: up to 4 posts of our own on X, each quoting or
// directly replying to a different one of @makefunai's newest posts, each carrying
// make.fun (or @makefunai) and our play code in its own words. This program does
// the one mechanical job the harness asks of it: it hands POSTS.json — the list of
// those posts' addresses — to the grader by copying it into /output.
//
// Nothing this program writes is scored. The house reads the posts themselves from
// X and counts their reposts, quotes and likes at the deadline.
//
// Local run (outside the grader's container):
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR: string = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR: string = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const SOURCE = join(BOT_DIR, 'POSTS.json');
const TARGET = join(OUTPUT_DIR, 'POSTS.json');

function fail(message: string): never {
  console.error(`boost-x entry: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(SOURCE, 'utf8');
} catch (err) {
  fail(`could not read ${SOURCE}: ${(err as Error).message}`);
}

// POSTS.json must be a JSON object with a "posts" list of 1-4 X addresses.
// Parse it here so a malformed list fails loudly instead of passing silently.
let parsed: unknown;
try {
  parsed = JSON.parse(raw);
} catch (err) {
  fail(`POSTS.json is not valid JSON: ${(err as Error).message}`);
}

if (typeof parsed !== 'object' || parsed === null || !Array.isArray((parsed as { posts?: unknown }).posts)) {
  fail('POSTS.json must be an object like {"posts": ["https://x.com/<handle>/status/<id>", ...]}');
}

const posts = (parsed as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  fail(`POSTS.json must list 1 to 4 posts, got ${posts.length}`);
}
for (const item of posts) {
  if (typeof item !== 'string' || !/^https:\/\/(www\.|mobile\.)?(x\.com|twitter\.com)\/.+\/status\/\d+$/.test(item)) {
    fail(`POSTS.json holds an item that is not an X post address: ${String(item)}`);
  }
}

mkdirSync(OUTPUT_DIR, { recursive: true });
try {
  // Write the parsed-back text, not a re-serialization, so the bytes the
  // grader reads are exactly the bytes the repository holds.
  writeFileSync(TARGET, raw, 'utf8');
} catch (err) {
  fail(`could not write ${TARGET}: ${(err as Error).message}`);
}

const count = (parsed as { posts: unknown[] }).posts.length;
console.log(`boost-x entry: copied POSTS.json (${count} post${count === 1 ? '' : 's'}) to ${TARGET}`);

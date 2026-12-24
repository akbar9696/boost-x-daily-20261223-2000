// Plum Dial Gust — validator for this round's Boost-X entry.
//
// The entry is a short list of X post addresses in POSTS.json: at most
// four posts, all from one public account, each one quoting a different
// @makefunai pool post from this round and carrying a like on its target.
// This program cannot see X, so it guards everything that can be checked
// from the addresses alone, then writes the list back out sorted by post
// id for the grader. Anything malformed stops the run with a reason on
// stderr instead of silently producing a shorter entry.
//
// Run it locally with:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// Node 22, standard library only, no network access.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// One parsed address: who posted it, the numeric post id, and the
// address exactly as it was listed, so the output preserves the input.
type Entry = {
  handle: string;
  id: bigint;
  address: string;
};

const inputDir = process.env.MAKEFUN_BOT_DIR || "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Canonical post addresses only: no query strings, no mobile host, no
// trailing path. A handle is 1-15 word characters; a modern post id is
// a long run of digits, and BigInt keeps every digit exact.
const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,})$/;

// The first @makefunai post in this round's pool. A quote older than the
// floor cannot be answering a pool post, so it is recycled, not entered.
const poolFloor = 2134386836470653401n;

function reject(why: string): never {
  process.stderr.write(`invalid POSTS.json: ${why}\n`);
  process.exit(1);
}

function readPostList(): unknown[] {
  let document: unknown;
  try {
    document = JSON.parse(readFileSync(join(inputDir, "POSTS.json"), "utf8"));
  } catch (error) {
    reject(error instanceof Error ? error.message : "unreadable file");
  }
  const list = (document as { posts?: unknown } | null)?.posts;
  if (!Array.isArray(list)) reject("posts must be a list of addresses");
  if (list.length < 1) reject("posts must name at least one address");
  if (list.length > 4) reject("posts must name at most four addresses");
  return list;
}

function parseEntry(item: unknown): Entry {
  if (typeof item !== "string") reject(`bad address: ${String(item)}`);
  const address = item.trim();
  const found = pattern.exec(address);
  if (!found) reject(`bad address: ${address}`);
  return { handle: found[1].toLowerCase(), id: BigInt(found[2]), address };
}

const entries = readPostList().map(parseEntry);

// Every post belongs to the same entrant account, and that account is
// never the house account whose posts form the pool.
const owners = new Set(entries.map((entry) => entry.handle));
if (owners.size !== 1) reject("every post must belong to the same account");
if (owners.has("makefunai")) reject("the house account cannot enter its own pool");

// Distinct, current posts only: no address twice, and nothing from
// before this round's pool opened.
if (new Set(entries.map((entry) => entry.id)).size !== entries.length) {
  reject("post ids must all differ");
}
if (entries.some((entry) => entry.id <= poolFloor)) {
  reject("every post must be newer than the pool floor post");
}
if (new Set(entries.map((entry) => entry.address)).size !== entries.length) {
  reject("post addresses must all differ");
}

// Ascending id order is also chronological order, which is how the
// grader expects to read the entry back.
entries.sort((left, right) => (left.id < right.id ? -1 : 1));

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, "POSTS.json"),
  JSON.stringify({ posts: entries.map((entry) => entry.address) }, null, 2) + "\n",
);
console.log(`wrote ${entries.length} post(s) for @${entries[0].handle}`);

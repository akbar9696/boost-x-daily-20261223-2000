// Plum Dial Gust — validator for this round's Boost-X entry.
//
// POSTS.json names the entry: at most four X post addresses, all from
// one public account, each quoting a different @makefunai pool post
// from this round and paired with a like on that target. This program
// cannot see X, so it guards everything the addresses alone can prove,
// then writes the list back out in ascending id order for the grader.
// A malformed list stops the run with the reason on stderr; it never
// silently shrinks the entry to whatever happened to parse.
//
// Local run:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
// Node 22, standard library only, no network access.

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

// One parsed address: the posting account, the exact numeric post id,
// and the address as listed, so the output preserves the input text.
type Entry = {
  handle: string;
  id: bigint;
  address: string;
};

const inputDir = process.env.MAKEFUN_BOT_DIR || "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

// Canonical addresses only: no query string, no mobile host, no extra
// path. Handles are 1-15 word characters and modern post ids are long
// digit runs; BigInt keeps every digit of the id exact.
const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,})$/;

// First @makefunai post in this round's pool. Anything at or below the
// floor predates the pool, so it cannot answer a pool post.
const poolFloor = 2134386836470653401n;

function reject(why: string): never {
  process.stderr.write(`invalid POSTS.json: ${why}\n`);
  process.exit(1);
}

function loadPostList(): unknown[] {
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

const entries = loadPostList().map(parseEntry);

// One entrant account for the whole list, and never the house account
// whose own posts make up the pool being answered.
const owners = new Set(entries.map((entry) => entry.handle));
if (owners.size !== 1) reject("every post must belong to the same account");
if (owners.has("makefunai")) reject("the house account cannot enter its own pool");

// Distinct posts, listed once each, all newer than the pool floor:
// recycled or repeated addresses are refused here, not by the grader.
if (new Set(entries.map((entry) => entry.id)).size !== entries.length) {
  reject("post ids must all differ");
}
if (new Set(entries.map((entry) => entry.address)).size !== entries.length) {
  reject("post addresses must all differ");
}
if (entries.some((entry) => entry.id <= poolFloor)) {
  reject("every post must be newer than the pool floor post");
}

// Ascending id order is chronological order, which is how the grader
// reads the entry back.
entries.sort((left, right) => (left.id < right.id ? -1 : 1));

mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, "POSTS.json"),
  JSON.stringify({ posts: entries.map((entry) => entry.address) }, null, 2) + "\n",
);
console.log(`wrote ${entries.length} post(s) for @${entries[0].handle}`);

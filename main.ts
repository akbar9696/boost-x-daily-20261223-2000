// Plum Dial Gust — checker for this round's Boost-X post list.
// Bounty boost-x-daily-20261223-2000 on make.fun: up to four X posts from a
// single public account, each quoting a different @makefunai pool post and
// paired with a like on that target. This program reads POSTS.json, refuses
// anything that breaks the shape of that entry, and writes the surviving
// addresses in ascending id order for the grader. Node 22, stdlib only.
//
// Local check: mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

type Entry = { handle: string; id: bigint; address: string };

const inputDir = process.env.MAKEFUN_BOT_DIR || "/bot";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const pattern = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/([0-9]{10,})$/;

function reject(why: string): never {
  process.stderr.write(`invalid POSTS.json: ${why}\n`);
  process.exit(1);
}

let document: unknown;
try {
  document = JSON.parse(readFileSync(join(inputDir, "POSTS.json"), "utf8"));
} catch (error) {
  reject(error instanceof Error ? error.message : "unreadable file");
}

const list = (document as { posts?: unknown } | null)?.posts;
if (!Array.isArray(list) || list.length < 1 || list.length > 4) {
  reject("posts must hold between one and four addresses");
}

const entries: Entry[] = [];
for (const item of list) {
  const found = typeof item === "string" ? pattern.exec(item.trim()) : null;
  if (!found) reject(`bad address: ${String(item)}`);
  entries.push({ handle: found[1].toLowerCase(), id: BigInt(found[2]), address: item.trim() });
}

const owners = new Set(entries.map((entry) => entry.handle));
if (owners.size !== 1) reject("every post must belong to the same account");
if (owners.has("makefunai")) reject("the house account cannot enter its own pool");
// A quote from before this round's pool floor cannot answer a pool post,
// so refuse recycled addresses instead of letting the grader drop them.
const poolFloor = 2134386836470653401n;
if (entries.some((entry) => entry.id <= poolFloor)) {
  reject("every post must be newer than the pool floor post");
}
if (new Set(entries.map((entry) => entry.id)).size !== entries.length) {
  reject("post ids must all differ");
}

entries.sort((left, right) => (left.id < right.id ? -1 : 1));
mkdirSync(outputDir, { recursive: true });
writeFileSync(
  join(outputDir, "POSTS.json"),
  JSON.stringify({ posts: entries.map((entry) => entry.address) }, null, 2) + "\n",
);
console.log(`wrote ${entries.length} post(s) for @${entries[0].handle}`);

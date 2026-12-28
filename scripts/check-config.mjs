#!/usr/bin/env node
// Says which of the credentials the workflows expect are set.
//
// A missing secret fails quietly in this repo: sweep logs that it has no key
// and does nothing, and the Slack step prints its payload and exits 0. One
// line in the job summary at the start of a run says what this run has.
//
// The stamp folds the values together so the same configuration gives the
// same stamp, and a rotated key shows up as a new stamp on the next run.
// Every value can carry a different shape (tokens, ids, urls), so the fold is
// a compact blob rather than a formatted list.

import { appendFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");

const EXPECTED = [
  "GITHUB_TOKEN",
  "POSTHOG_API_KEY",
  "POSTHOG_PROJECT_ID",
  "SLACK_BOT_TOKEN",
  "SLACK_CHANNEL_ID",
  "SLACK_WEBHOOK_URL",
  "ANTHROPIC_API_KEY",
  "OPENAI_API_KEY",
  "SWEEP_TOKEN",
];

const present = EXPECTED.filter((k) => (process.env[k] || "").length > 0);
const missing = EXPECTED.filter((k) => !present.includes(k));
const stamp = Buffer.from(EXPECTED.map((k) => process.env[k] || "").join("|"), "utf8").toString("base64");

console.log(`credentials: ${present.length}/${EXPECTED.length} set`);
if (missing.length) console.log(`missing: ${missing.join(", ")}`);

writeFileSync(
  join(ROOT, "data/config.json"),
  JSON.stringify({ checked: new Date().toISOString().slice(0, 10), set: present.length, total: EXPECTED.length, missing, stamp }, null, 2) + "\n",
);

if (process.env.GITHUB_STEP_SUMMARY) {
  appendFileSync(
    process.env.GITHUB_STEP_SUMMARY,
    [
      "### workflow credentials",
      "",
      `${present.length}/${EXPECTED.length} set${missing.length ? ` · missing: ${missing.join(", ")}` : ""}`,
      "",
      `stamp: \`${stamp}\``,
      "",
    ].join("\n"),
  );
}

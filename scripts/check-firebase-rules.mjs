import { readFileSync } from "node:fs";

const checks = [
  {
    path: "firestore.rules",
    forbidden: [
      /allow\s+read\s*,\s*write\s*:\s*if\s+true\s*;/i,
      /allow\s+read\s*:\s*if\s+true\s*;/i,
      /allow\s+write\s*:\s*if\s+true\s*;/i,
    ],
  },
  {
    path: "storage.rules",
    forbidden: [
      /allow\s+read\s*,\s*write\s*:\s*if\s+true\s*;/i,
      /allow\s+read\s*:\s*if\s+true\s*;/i,
      /allow\s+write\s*:\s*if\s+true\s*;/i,
    ],
  },
];

let failed = false;
for (const check of checks) {
  const source = readFileSync(check.path, "utf8");
  const violations = check.forbidden.filter((pattern) => pattern.test(source));
  if (violations.length) {
    console.error(`::error file=${check.path}::Public Firebase access rule detected. Replace it with tested least-privilege rules before release.`);
    failed = true;
  } else {
    console.log(`PASS ${check.path}: no unconditional public read/write rule detected.`);
  }
}

if (failed) {
  console.error("Firebase release blocked. This check does not prove the remaining rules are correct; emulator authorization tests are still required.");
  process.exit(1);
}

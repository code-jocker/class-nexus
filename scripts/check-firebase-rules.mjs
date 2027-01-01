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
    console.error(\`::error file=\${check.path}::Public Firebase access rule detected. Replace it with tested least-privilege rules before release.\`);
    failed = true;
  } else {
    console.log(\`PASS \${check.path}: no unconditional public read/write rule detected.\`);
  }
}

const authPath = "lib/auth.ts";
const authSource = readFileSync(authPath, "utf8");
const legacyCredentialPatterns = [
  { pattern: /passwordHash\s*:\s*data\.password/, reason: "registration stores the submitted password in the profile document" },
  { pattern: /found\.passwordHash\s*=\s*newPassword/, reason: "password reset writes the submitted password into the profile document" },
  { pattern: /found\.passwordHash\s*!==\s*password/, reason: "student login compares a submitted password against a client-readable profile field" },
  { pattern: /recoveryCode:\s*code/, reason: "password recovery returns the recovery code to the browser" },
];
for (const item of legacyCredentialPatterns) {
  if (item.pattern.test(authSource)) {
    console.error(\`::error file=\${authPath}::Legacy credential flow detected: \${item.reason}.\`);
    failed = true;
  }
}

if (failed) {
  console.error("Firebase release blocked. Removing these patterns is not sufficient by itself: add Firebase Auth migration and Firebase Emulator authorization tests before enabling production deployment.");
  process.exit(1);
}
console.log("PASS student credential source checks.");

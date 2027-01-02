# Firebase security migration plan

## Status

This document records the minimum safe migration sequence for Class Nexus. It does not change live Firebase configuration and is not authorization to deploy the current rules.

## Current blockers verified in the repository

- `firestore.rules` grants public read and write access to every document.
- `storage.rules` grants public read and write access to every object.
- Student profiles are read through the client-side `getAllUserProfiles()` flow and the legacy login compares a stored `passwordHash` field directly with the supplied password.
- Student registration writes the submitted password into `passwordHash`; this is plaintext storage, not a password hash.
- Password recovery generates a code in the browser, writes it into the profile, and returns the code to the browser. The reset flow writes the new password into the same profile field.
- The Teacher Portal login now requires a Firebase Auth custom claim, but no trusted claim-provisioning workflow is included in this change.

## Do not deploy the existing rules

Do not deploy the repository's current Firestore or Storage rules to a project containing real student or teacher data. They allow unauthenticated public access.

Do not replace them with a blanket deny-all rule as a quick fix either: the current client relies on Firestore for syllabus, profile, progress, exam, notification, activity, group, and other application workflows. A deny-all deployment would interrupt those workflows without completing the migration.

## Required migration sequence

### 1. Establish the data model and ownership

Inventory every Firestore collection and Storage path used by the app. For each path, document:
- which signed-in identity owns or may read the record;
- which roles may create, update, or delete it;
- whether teacher-wide access is required;
- whether the data contains student personal information or assessment records.

Do not infer access from a client-supplied role, UID, username, or localStorage value.

### 2. Move student identity to Firebase Authentication

- Create Firebase Auth accounts through a trusted server-side process or Firebase Auth client SDK flow.
- Use Firebase Auth UID as the canonical profile document ID.
- Keep profile metadata (name, username, level, trade, approval status) separate from credentials.
- Never store passwords, password hashes generated in the browser, or recovery codes in Firestore.
- Plan a controlled migration for existing accounts; do not silently reset or overwrite existing credentials.

### 3. Move privileged operations to trusted server code

- Enforce teacher/admin authorization using verified Firebase ID-token claims in Cloud Functions.
- Only a trusted, separately authorized provisioning process may assign or revoke custom claims.
- Do not expose a callable function that lets a user grant their own role.
- Require App Check where appropriate, while remembering App Check is not a substitute for user authorization.

### 3a. Provision the first Teacher Admin through a trusted operator

A non-callable Admin SDK CLI script is available at `functions/scripts/provision-teacher-admin.cjs`. It:
- requires Application Default Credentials from a trusted operator environment;
- refuses to run unless the selected project is exactly `clever-c5b37`;
- requires an existing Firebase Authentication account with a verified email;
- preserves existing custom claims and sets only `teacherAdmin: true`;
- does not expose an HTTP/callable endpoint that lets a user grant themselves access.

On a trusted administrator workstation, authenticate with Google Application Default Credentials, then run in PowerShell:

```powershell
gcloud auth application-default login
$env:GCLOUD_PROJECT = "clever-c5b37"
$env:TEACHER_ADMIN_EMAIL = "verified-account@example.com"
npm --prefix functions run provision:teacher-admin
```

Use the actual verified Firebase Authentication email in place of the example. Never put a service-account key or password in the repository or chat. This command must be run only by a trusted project operator. After provisioning, the user must refresh their Firebase ID token and sign in again. This establishes the custom claim; it does not replace the still-required Firestore and Storage rules migration.

### 4. Replace password recovery

Use Firebase Authentication's supported email-action password reset flow for email-backed accounts. For accounts without email, design a teacher-mediated recovery process with server-side authorization, rate limiting, short-lived one-time codes, and audit logging. Never return recovery secrets in an ordinary client response or store them in plaintext.

### 5. Write and test least-privilege Firestore and Storage rules

Rules must be based on verified authentication and server-controlled role/ownership fields. Add emulator tests for:
- unauthenticated reads and writes denied;
- a student can access only their own permitted records;
- a student cannot change their own role, approval status, or ownership;
- a teacher can access only assigned classes/trades;
- an administrator can perform only explicitly approved administrative actions;
- Storage uploads enforce path ownership, size, and content-type constraints.

### 6. Deploy in stages

1. Back up production data and confirm a rollback plan.
2. Deploy and test Functions and rules in a non-production Firebase project.
3. Run the full app workflows with test accounts for each role.
4. Review migration and privacy impact with the responsible project administrator.
5. Deploy rules and Functions before enabling client features that depend on them.
6. Monitor denied requests and authentication failures; keep rollback artifacts ready.

## Acceptance criteria before production deployment

- No public read/write rule remains for student or teacher data.
- No plaintext password or recovery code is stored or returned.
- Role changes are impossible from ordinary client requests.
- Automated emulator tests cover the role and ownership matrix.
- Existing registration, login, approval, syllabus, exams, progress, notifications, and uploads have been tested against the new rules.
- A responsible project administrator has reviewed the production migration and rollback plan.

## Current deployment decision

**Blocked.** Keep the current live deployment unchanged until the migration is implemented and tested. The existing public rules must not be deployed to production.

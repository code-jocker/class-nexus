# Firebase authorization inventory and release blockers

This inventory is based on the current client-side Firestore calls in `lib/db.ts`.
It is not a deployable ruleset. Several queries read entire collections and rely on
client-side filtering, so rules cannot safely be tightened without first changing
those queries and testing every user flow in the Firebase Emulator.

## Collections observed

| Collection | Observed use | Required migration before restrictive rules |
|---|---|---|
| `users` | Student profiles, account status, registration and profile updates | Move credentials out of profile docs; use Firebase Auth UID; allow users to read only their own safe profile; teacher operations need server-verified admin claims |
| `presence` | Per-user focus/presence counters | Owner-scoped student writes with validated fields; teacher-only review |
| `syllabi` and `syllabi/{id}/chunks` | Syllabus catalog, content and chunked content | Decide published-read policy; teacher-only create/update/delete; test published vs draft |
| `trades` | Trade catalog and metadata | Public read only if intended; teacher-only writes |
| `userProgress` | Per-student progress | Student owner read/write with field validation; teacher read only |
| `studentNotifications` | Notifications addressed to a student | Student owner read/update limited to read state; teacher-only create/delete |
| `activityLogs` | Audit events | Student must not write arbitrary audit records; server-generated or teacher-only writes; teacher-only reads |
| `topicTimeRecords` | Topic activity/time records | Student owner-scoped writes; teacher-only aggregate access |
| `assignments` | Assignment catalog and management | Published read policy; teacher-only writes |
| `submissions` | Student assignment submissions | Student owner create/read own; teacher read/review; immutable ownership fields |
| `groups` | Group management and membership | Membership-scoped reads; teacher-only management; validate membership changes |
| `group_evaluations` | Group evaluations | Teacher-only writes; reads scoped to involved students if required |
| `exams` | Exam definitions and scheduling | Published read policy; teacher-only authoring and deletion |
| `exam_attempts` | Student exam attempts | Student owner create/read own; teacher read/review; prevent changing score/ownership fields |
| `live_exam_sessions` | Live exam session state | Teacher-controlled session creation; student access scoped to participant and validated state transitions |
| `developer_tips` | Tips catalog | Public read only if content is public; teacher-only writes |
| `suggestions` | Student suggestions | Student owner create/read own; teacher review and moderation |
| `broadcast_bulletins` | Announcements | Authenticated read; teacher-only writes |
| `coding_challenges` | Challenge catalog | Published read policy; teacher-only writes |
| `challenge_submissions` | Student challenge submissions | Student owner create/read own; teacher read/review |
| `calendar_events` | Calendar | Authenticated read; teacher-only writes |
| `internships` | Internship placements | Student owner read own; teacher-only writes |

## Critical findings

1. The existing Firestore rules grant unconditional public read/write access.
2. The existing Storage rules grant unconditional public read/write access.
3. Student registration stores the submitted password in the `users` profile document.
4. Student login compares the submitted password with that profile field in browser code.
5. Password reset writes the new password into the same profile document.
6. Password recovery generates a code in browser code, writes it to the profile, and returns it to the browser.
7. Many teacher-facing functions fetch complete collections. Firestore rules are not filters; these queries must be changed to match ownership and authorization rules.
8. The current student sign-in flow does not establish a Firebase Authentication session. Rules based on `request.auth.uid` will therefore reject student access until the Auth migration is complete.
9. No complete Storage upload/download path inventory has yet been verified. Do not replace Storage rules with guessed path assumptions.

## Safe implementation sequence

1. Preserve a backup/export of existing Firestore data before migration.
2. Implement Firebase Authentication registration, sign-in, password reset and account linking for students. Keep profile documents free of passwords and recovery secrets.
3. Add a controlled server-side account provisioning path. Never trust a client-written role field. Teacher access must be based on a verified custom claim.
4. Change collection-wide reads to owner-scoped queries and separate teacher-only operations.
5. Inventory all Storage references and define ownership-based paths.
6. Add Firebase Emulator tests for student A vs student B, unauthenticated users, ordinary teachers, and teacher admins.
7. Only after tests pass, deploy Firestore and Storage rules to `class-nexus-2b7db`.
8. Deploy Functions and Hosting separately, verify workflows, then test student and teacher journeys.

## Current CI gate

`scripts/check-firebase-rules.mjs` blocks release when it detects unconditional
public Firestore/Storage rules or the known legacy plaintext student credential
patterns. Passing this static check alone does not prove rules are secure; emulator
authorization tests remain mandatory.

## Deployment decision

Do not merge or deploy the current branch to production while the gate fails.
Do not deploy replacement rules until the data model, Auth migration, Storage
paths, and emulator tests are complete. This protects existing student data and
avoids locking all users out with a guessed deny-all ruleset.

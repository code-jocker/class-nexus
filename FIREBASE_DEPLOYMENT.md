# Class Nexus Firebase deployment

## Target architecture

- **Firebase Hosting:** serves the Next.js static export from `out/`.
- **Cloud Functions for Firebase (2nd gen):** Node.js 20 backend, deployed in `europe-west1`.
- **Firebase Authentication:** identity provider for authenticated callable functions.
- **Cloud Firestore and Cloud Storage:** existing data services remain in the current project.

The Firebase CLI project alias in `.firebaserc` remains `clever-c5b37`. No project migration or project-ID replacement is performed by this change.

## Before deploying

1. In Firebase Console, open project `clever-c5b37` and confirm the Hosting site ID. The current `firebase.json` still names `syllabus-ad688`; this was deliberately not changed because its ownership was not verified. If that site is not listed under `clever-c5b37`, update the Hosting site configuration to the correct site before deploying.
2. Confirm the Firebase Web App registered under `clever-c5b37` and set the matching public web configuration as GitHub repository Actions variables:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
3. A project owner should create a least-privilege deployment service account and store its JSON credential as the GitHub Actions secret `FIREBASE_SERVICE_ACCOUNT_CLEVER_C5B37`. Never commit this credential.
4. Enable the required Firebase products and APIs in the project. Cloud Functions deployment may require the Blaze billing plan. The project owner should review billing and quotas before enabling it.
5. Run the **Deploy Firebase** workflow manually from GitHub Actions after the site ID and variables are verified.

## Current security migration status — not complete

The current app still contains legacy client-side student authentication and client-controlled admin session state. The existing Firestore and Storage rules are permissive. This infrastructure commit intentionally does **not** replace those rules with an authentication-only policy, because that would break the current student workflows before they are migrated.

Before production use, complete and test these items:

- Migrate student accounts to Firebase Authentication, including accounts whose legacy profile does not have an email address.
- Replace client-side admin TOTP verification with a callable/server-side flow backed by a newly rotated secret in Secret Manager. The previously embedded TOTP secret must be considered compromised and rotated by the project owner.
- Remove automatic teacher-account creation, the emergency master reset code, plaintext password storage, and client-returned password recovery codes.
- Move privileged writes behind trusted Functions and enforce role/ownership checks in Firestore and Storage rules.
- Add Firebase Emulator Suite tests for rules and callable functions, and verify existing student/admin flows before deploying restrictive rules.

The `deploymentHealth` callable is only an authenticated deployment smoke test. It is not an application authorization system and does not replace the migration above.

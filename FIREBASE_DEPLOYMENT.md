# Class Nexus Firebase deployment

## Selected Firebase project

- **Project name:** class-nexus
- **Project ID:** `class-nexus-2b7db`
- **Project number:** `522845540922`
- **Web app ID:** `1:522845540922:web:cf0a41643af056113c5b03`
- **Storage bucket:** `class-nexus-2b7db.firebasestorage.app`

The Firebase CLI default alias in `.firebaserc` is set to `class-nexus-2b7db`. The previous project `clever-c5b37` is no longer the deployment target. No data is copied or deleted in either Firebase project by this repository change.

## Target architecture

- **Firebase Hosting:** serves the Next.js static export from `out/`. The explicit `site` override is omitted so the Firebase CLI uses the selected project's default Hosting site.
- **Cloud Functions for Firebase (2nd gen):** Node.js 20 backend, deployed in `europe-west1`.
- **Firebase Authentication:** identity provider for authenticated callable functions.
- **Cloud Firestore and Cloud Storage:** app data and uploaded files, once enabled and migrated safely.
- **GitHub Actions:** CI build and a manual deployment workflow.

## Firebase Console setup

1. Confirm that the registered web app is named **Class Nexus Web** (the supplied configuration is already represented in `.env.example`).
2. Under **Build → Authentication**, enable Email/Password. Do not assume this alone migrates existing student accounts.
3. Under **Build → Firestore Database**, create the database in the intended region after checking the app's data and residency requirements.
4. Under **Build → Storage**, initialize the bucket shown above.
5. Under **Hosting**, initialize Hosting and confirm the default site address. This repository intentionally does not hardcode a Hosting site ID.
6. Enable the Cloud Functions and required Google Cloud APIs. Cloud Functions deployment requires the Blaze billing plan; the project owner should review expected charges and budget alerts before upgrading.
7. Review App Check configuration before enforcing it on production traffic. The current smoke-test callable enforces App Check, so a client must be configured to obtain valid App Check tokens before it can call that function.

## GitHub Actions configuration

Set these repository Actions variables under **Settings → Secrets and variables → Actions → Variables**:

- `NEXT_PUBLIC_FIREBASE_API_KEY`
- `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
- `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
- `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
- `NEXT_PUBLIC_FIREBASE_APP_ID`

The project ID is fixed in the workflow to `class-nexus-2b7db`.

A project owner should configure a narrowly scoped deployment identity and add its credential as the Actions secret:

- `FIREBASE_SERVICE_ACCOUNT_CLASS_NEXUS_2B7DB`

Prefer Workload Identity Federation over long-lived service-account JSON where the GitHub/Firebase setup supports it. Never commit service-account credentials, private keys, or admin secrets.

Run **Deploy Firebase** manually from GitHub Actions after CI succeeds and the Firebase products are enabled.

## Security migration status — not production-ready

The existing app still has legacy client-side student authentication, client-controlled admin session state, a hardcoded client-side TOTP fallback, and public Firestore and Storage rules. This infrastructure configuration change does not fix those application-level vulnerabilities.

Do not deploy the current Firestore or Storage rules to a live database containing real student information. Before production use:

- Migrate student identities to Firebase Authentication with a verified plan for accounts without email addresses.
- Replace client-side TOTP with server-side verification backed by a newly rotated secret in Secret Manager. Treat the previously embedded TOTP secret as compromised.
- Remove automatic teacher-account creation, the emergency master reset code, plaintext password storage, and client-returned recovery codes.
- Move privileged writes behind trusted Functions and enforce role/ownership checks in Firestore and Storage rules.
- Add Firebase Emulator Suite tests for Firestore rules, Storage rules, and callable functions.
- Verify existing student and teacher workflows against a staging dataset before enabling restrictive rules.

The `deploymentHealth` callable is only an authenticated deployment smoke test. It is not an application authorization system and does not replace the migration above.

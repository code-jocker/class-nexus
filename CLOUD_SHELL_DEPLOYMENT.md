# Class Nexus — Cloud Shell deployment

Target architecture:

- **Firebase project:** `clever-c5b37`
- **Firebase Hosting:** public HTTPS entry point
- **Cloud Run:** full Next.js 16 application runtime (`class-nexus-web`)
- **Firestore, Firebase Authentication and Storage:** existing Firebase services
- **Region:** `europe-west1`

Firebase Hosting forwards application requests to Cloud Run. This is required because Class Nexus uses Next.js server-side features; it must not be deployed as a static `out/` export.

## Important production safety gate

Do **not** expose this app to real students or upload the repository's current Firestore/Storage rules yet.

The current repository rules contain unrestricted `allow read, write: if true` access. The admin TOTP implementation also contains a shared fallback secret in client-side code. Both are production blockers. Before opening the service to users:

1. Replace Firestore and Storage rules with rules based on the actual collection schema and Firebase Authentication identities.
2. Move administrator TOTP enrollment and verification to trusted server-side code, with unique secrets per administrator. Remove the shared fallback secret and every `NEXT_PUBLIC_...` TOTP secret.
3. Verify the existing Firebase Authentication sign-in and role checks work with those rules.
4. Test with a student account, teacher account and unauthenticated browser.
5. Do not run `firebase deploy --only firestore:rules,storage` until the replacement rules have been reviewed and tested.

The commands below prepare and deploy the application runtime and Hosting route. They do not deploy Firestore or Storage rules. A publicly reachable Hosting URL is not a production-safe launch until the blockers above are resolved.

## 1. Open Cloud Shell and select the existing project

Open Cloud Shell from Google Cloud Console. Run:

```bash
gcloud auth list
gcloud config set project clever-c5b37
gcloud config get-value project
```

The last command must print `clever-c5b37`.

Cloud Run source deployments require a billing-enabled Google Cloud project. Firebase Spark does not itself enable Cloud Run billing. Attach a billing account in Google Cloud Console if Google Cloud requests one; review the Cloud Run, Cloud Build and Artifact Registry costs before continuing.

## 2. Enable the required Google Cloud APIs

```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com
```

## 3. Get the deployment-ready repository branch

This branch contains the Cloud Run/Firebase Hosting configuration:

```bash
git clone --branch deploy/cloud-run-firebase-hosting https://github.com/code-jocker/class-nexus.git
cd class-nexus
```

When these deployment changes are merged into `main`, use `git clone https://github.com/code-jocker/class-nexus.git` instead.

## 4. Install dependencies and validate the application

```bash
node --version
npm ci
npm run typecheck
```

Use Node.js 22 or newer. If type checking fails, stop and fix the reported errors before deploying. Run the production build after setting the Firebase web configuration in Step 5.

## 5. Read the Firebase Web App configuration

In Firebase Console:

1. Open project **clever** (`clever-c5b37`).
2. Open **Project settings → General**.
3. Under **Your apps**, select the Class Nexus web app. If there is no web app registered, register a web app in this same project; do not create another Firebase project.
4. Copy the Web App configuration values: API key, Auth domain, Project ID, Storage bucket, Messaging sender ID and App ID.

The Firebase Web API key is a client configuration value, not an admin credential. Never put service-account JSON, private keys or Gemini API keys in a `NEXT_PUBLIC_...` variable.

Set the values in this Cloud Shell session. Replace each placeholder with the exact value from Firebase Console:

```bash
export NEXT_PUBLIC_FIREBASE_API_KEY='PASTE_FIREBASE_WEB_API_KEY'
export NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN='clever-c5b37.firebaseapp.com'
export NEXT_PUBLIC_FIREBASE_PROJECT_ID='clever-c5b37'
export NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET='PASTE_FIREBASE_STORAGE_BUCKET'
export NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID='PASTE_FIREBASE_SENDER_ID'
export NEXT_PUBLIC_FIREBASE_APP_ID='PASTE_FIREBASE_APP_ID'
```

Check that the project ID is correct without printing the API key:

```bash
test "$NEXT_PUBLIC_FIREBASE_PROJECT_ID" = "clever-c5b37" && echo "Firebase project configured"
```

## 6. Build and deploy the Next.js application to Cloud Run

Run a local production build once with the configuration exported above:

```bash
npm run build
```

If it fails, stop and fix the errors before deploying.

The Firebase client configuration must be present during the Next.js build because `NEXT_PUBLIC_*` values are embedded in the browser bundle. The same values are are also set at runtime. The Cloud Run source build uses the `--set-build-env-vars` values below.

```bash
gcloud run deploy class-nexus-web \
  --source . \
  --project clever-c5b37 \
  --region europe-west1 \
  --allow-unauthenticated \
  --port 8080 \
  --set-build-env-vars "NEXT_PUBLIC_FIREBASE_API_KEY=$NEXT_PUBLIC_FIREBASE_API_KEY,NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=$NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,NEXT_PUBLIC_FIREBASE_PROJECT_ID=$NEXT_PUBLIC_FIREBASE_PROJECT_ID,NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=$NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=$NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,NEXT_PUBLIC_FIREBASE_APP_ID=$NEXT_PUBLIC_FIREBASE_APP_ID" \
  --set-env-vars "NEXT_PUBLIC_FIREBASE_API_KEY=$NEXT_PUBLIC_FIREBASE_API_KEY,NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=$NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,NEXT_PUBLIC_FIREBASE_PROJECT_ID=$NEXT_PUBLIC_FIREBASE_PROJECT_ID,NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=$NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=$NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,NEXT_PUBLIC_FIREBASE_APP_ID=$NEXT_PUBLIC_FIREBASE_APP_ID"
```

Cloud Run will use Google Cloud Buildpacks to install dependencies, build the Next.js app and start it on port 8080. Wait for the deployment to finish, then inspect the service:

```bash
gcloud run services describe class-nexus-web \
  --project clever-c5b37 \
  --region europe-west1 \
  --format='value(status.url)'
```

Open the returned Cloud Run URL and check that the home page loads. This direct URL is useful for diagnostics; the intended public URL is Firebase Hosting.

## 7. Deploy Firebase Hosting routing

Install Firebase CLI in Cloud Shell and sign in if prompted:

```bash
npm install --global firebase-tools
firebase login
firebase hosting:sites:list --project clever-c5b37
```

If the project has no Hosting site yet, create its default site with:

```bash
firebase hosting:sites:create clever-c5b37 --project clever-c5b37
```

The repository's `firebase.json` routes all Hosting paths to the Cloud Run service `class-nexus-web` in `europe-west1`. Deploy Hosting only:

```bash
firebase deploy --only hosting --project clever-c5b37
```

Do not add `--only firestore,storage` and do not deploy the current rules.

Firebase Hosting will show the available Hosting URL at the end of deployment. The default site URL is usually `https://clever-c5b37.web.app`, but use the exact URL printed by the CLI.

## 8. Verify the deployed app

```bash
curl -I https://clever-c5b37.web.app
```

Then test in a private/incognito browser:

- Home page and syllabus catalogue
- Student sign-in and sign-out
- Teacher sign-in and admin access
- Syllabus viewer and PDF parsing
- Assignment and exam pages
- File upload/download
- AI syllabus extraction (only after a Gemini key is configured securely)
- Refreshing nested routes directly

Do not create public test accounts with real student data.

## 9. Configure Gemini securely (when the server-side flow is ready)

The app reads `GEMINI_API_KEY` on the server. Do not set `NEXT_PUBLIC_GEMINI_API_KEY`.

Store the key in Secret Manager, grant access only to the Cloud Run runtime service account, then attach it to the Cloud Run service with `--set-secrets GEMINI_API_KEY=gemini-api-key:latest`. Do not paste the key into Git, this document, a Dockerfile, or a browser-exposed environment variable.

## 10. Future updates

After pushing a tested change to the deployment branch (or `main` after merge), in Cloud Shell:

```bash
cd ~/class-nexus
git pull
npm ci
npm run typecheck
npm run build
gcloud run deploy class-nexus-web --source . --project clever-c5b37 --region europe-west1
firebase deploy --only hosting --project clever-c5b37
```

If you change Firebase Web App configuration, repeat the full Cloud Run deploy and pass the updated `--set-build-env-vars` and `--set-env-vars` values.

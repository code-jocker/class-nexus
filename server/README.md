# Class Nexus API

TypeScript API foundation for Render. Firebase Authentication remains the identity provider; MongoDB Atlas is the intended application database.

## Local development
1. Copy `.env.example` to `.env` and fill in local values. Never commit `.env`.
2. Configure Firebase Admin credentials locally using the service-account JSON environment variable or Google Application Default Credentials.
3. Run `npm ci`, `npm run dev`, and open `/health/live`.

## Render
The root `render.yaml` describes the web service. Set `MONGODB_URI`, `FIREBASE_SERVICE_ACCOUNT_JSON`, and `CORS_ORIGINS` in Render's environment settings. The Firebase service account must belong to project `clever-c5b37`. Do not commit credentials or expose a production MongoDB cluster to the public internet.

## Routes
- `GET /health/live`: process liveness.
- `GET /health/ready`: MongoDB readiness.
- `GET /v1/me`: verified Firebase identity.
- `GET /v1/admin/health`: requires the trusted `teacherAdmin: true` Firebase custom claim.

Application-data routes must be added with explicit ownership and role checks. This foundation intentionally exposes no generic collection CRUD and does not yet switch existing Firestore reads or writes.

## Migration status
This API foundation does not migrate production data or switch frontend traffic. Keep Firestore data and existing application traffic unchanged until a separately tested, resumable migration and feature-by-feature cutover are completed.

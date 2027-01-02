# Class Nexus API

A separate Render-hosted TypeScript API foundation for Class Nexus. Firebase Authentication remains the identity provider; MongoDB Atlas is the intended application database.

## Local development

1. Copy `.env.example` to `.env` and fill in values locally. Do not commit `.env`.
2. Configure a Firebase Admin service-account JSON value for local development, or use Google Application Default Credentials.
3. Run `npm ci`, `npm run dev`, and open `/health/live`.

## Render

The root `render.yaml` describes the web service. Set `MONGODB_URI`, `FIREBASE_SERVICE_ACCOUNT_JSON`, and `CORS_ORIGINS` as secret/environment values in Render. The Firebase service account must belong to project `clever-c5b37`. Restrict the MongoDB Atlas network access to the Render service's supported egress strategy; do not leave a production cluster open to the world.

## Routes

- `GET /health/live`: process liveness.
- `GET /health/ready`: database readiness.
- `GET /v1/me`: verified Firebase identity.
- `GET /v1/admin/health`: requires the trusted `teacherAdmin: true` Firebase custom claim.

All application-data routes must be added with explicit ownership and role checks. This foundation intentionally does not expose generic collection CRUD or migrate/switch existing Firestore reads and writes yet.

## Migration status

This API foundation does not itself migrate production data or switch the frontend. Keep Firestore data and existing application traffic unchanged until a separately tested, resumable migration and feature-by-feature API cutover are completed.

import { initializeApp } from "firebase-admin/app";
import { HttpsError, onCall } from "firebase-functions/v2/https";

initializeApp();

/**
 * Authenticated deployment smoke test.
 *
 * This intentionally does not grant application roles or perform privileged
 * data operations. It verifies that the Functions runtime and Firebase Auth
 * integration are reachable after deployment.
 */
export const deploymentHealth = onCall(
  { enforceAppCheck: true, region: "europe-west1" },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError("unauthenticated", "Sign in is required.");
    }

    return {
      ok: true,
      uid: request.auth.uid,
      service: "class-nexus-functions",
      timestamp: new Date().toISOString()
    };
  }
);

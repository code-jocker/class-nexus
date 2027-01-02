const { applicationDefault, initializeApp } = require("firebase-admin/app");
const { getAuth } = require("firebase-admin/auth");

const projectId =
  process.env.GCLOUD_PROJECT ||
  process.env.GOOGLE_CLOUD_PROJECT ||
  process.env.FIREBASE_PROJECT_ID;
const email = (process.env.TEACHER_ADMIN_EMAIL || "").trim().toLowerCase();

async function main() {
  if (projectId !== "clever-c5b37") {
    throw new Error("Refusing to provision a teacher admin outside Firebase project clever-c5b37. Set GCLOUD_PROJECT=clever-c5b37.");
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error("Set TEACHER_ADMIN_EMAIL to the existing, verified Firebase Authentication account email.");
  }

  initializeApp({
    credential: applicationDefault(),
    projectId,
  });

  const auth = getAuth();
  const user = await auth.getUserByEmail(email);
  if (!user.emailVerified) {
    throw new Error("The Firebase Authentication account email must be verified before admin provisioning.");
  }

  await auth.setCustomUserClaims(user.uid, {
    ...(user.customClaims || {}),
    teacherAdmin: true,
  });

  console.log("Teacher Admin claim assigned.");
  console.log("Project:", projectId);
  console.log("Account:", user.email);
  console.log("UID:", user.uid);
  console.log("The user must refresh their Firebase ID token before the claim appears.");
}

main().catch((error) => {
  console.error("Teacher Admin provisioning failed:", error.message);
  process.exitCode = 1;
});

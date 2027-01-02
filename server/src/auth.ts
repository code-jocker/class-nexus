import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import type { NextFunction, Request, Response } from "express";

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error("FIREBASE_PROJECT_ID must be configured.");

if (getApps().length === 0) {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (raw) {
    const account = JSON.parse(raw) as { project_id?: string; client_email?: string; private_key?: string };
    if (account.project_id !== projectId) throw new Error("Firebase service-account project does not match FIREBASE_PROJECT_ID.");
    if (!account.client_email || !account.private_key) throw new Error("Firebase service-account JSON is incomplete.");
    initializeApp({
      credential: cert({ projectId: account.project_id, clientEmail: account.client_email, privateKey: account.private_key }),
      projectId
    });
  } else {
    initializeApp({ credential: applicationDefault(), projectId });
  }
}

export interface AuthenticatedUser {
  uid: string;
  email?: string;
  emailVerified: boolean;
  teacherAdmin: boolean;
}

declare global {
  namespace Express {
    interface Request { user?: AuthenticatedUser; }
  }
}

export async function requireAuthentication(req: Request, res: Response, next: NextFunction): Promise<void> {
  const match = req.header("authorization")?.match(/^Bearer\s+(.+)$/i);
  if (!match) { res.status(401).json({ error: "Authentication required." }); return; }
  try {
    const decoded = await getAuth().verifyIdToken(match[1], true);
    req.user = { uid: decoded.uid, email: decoded.email, emailVerified: decoded.email_verified === true, teacherAdmin: decoded.teacherAdmin === true };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired authentication token." });
  }
}

export function requireTeacherAdmin(req: Request, res: Response, next: NextFunction): void {
  if (!req.user?.teacherAdmin) { res.status(403).json({ error: "Teacher administrator access required." }); return; }
  next();
}

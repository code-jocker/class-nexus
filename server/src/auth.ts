import { applicationDefault, cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import type { NextFunction, Request, Response } from "express";

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) {
  throw new Error("FIREBASE_PROJECT_ID must be configured.");
}

if (getApps().length === 0) {
  const serviceAccountJson = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  if (serviceAccountJson) {
    const serviceAccount = JSON.parse(serviceAccountJson) as {
      project_id?: string;
      client_email?: string;
      private_key?: string;
    };
    if (serviceAccount.project_id !== projectId) {
      throw new Error("Firebase service-account project does not match FIREBASE_PROJECT_ID.");
    }
    initializeApp({ credential: cert(serviceAccount), projectId });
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
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function requireAuthentication(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const authorization = req.header("authorization");
  const match = authorization?.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }

  try {
    const decoded = await getAuth().verifyIdToken(match[1], true);
    req.user = {
      uid: decoded.uid,
      email: decoded.email,
      emailVerified: decoded.email_verified === true,
      teacherAdmin: decoded.teacherAdmin === true
    };
    next();
  } catch {
    res.status(401).json({ error: "Invalid or expired authentication token." });
  }
}

export function requireTeacherAdmin(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  if (!req.user?.teacherAdmin) {
    res.status(403).json({ error: "Teacher administrator access required." });
    return;
  }
  next();
}

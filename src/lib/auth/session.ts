import 'server-only';
import { cookies } from 'next/headers';
import { adminAuth } from '@/lib/firebase/admin';
import type { AppUser } from '@/types/user';

const SESSION_COOKIE_NAME = '__session';
const SESSION_DURATION_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

/**
 * Creates a Firebase session cookie from a client-side ID token and sets it
 * as an HttpOnly cookie on the response.
 */
export async function createSession(idToken: string): Promise<void> {
  const sessionCookie = await adminAuth.createSessionCookie(idToken, {
    expiresIn: SESSION_DURATION_MS,
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionCookie, {
    maxAge: SESSION_DURATION_MS / 1000,
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
  });
}

/**
 * Verifies the session cookie and returns the decoded token claims,
 * or null if invalid/missing.
 */
export async function getSession(): Promise<{ uid: string; role: string; email: string } | null> {
  try {
    const cookieStore = await cookies();
    const sessionCookie = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!sessionCookie) return null;

    const decodedClaims = await adminAuth.verifySessionCookie(sessionCookie, true);
    return {
      uid: decodedClaims.uid,
      role: (decodedClaims.role as string) ?? 'employee',
      email: decodedClaims.email ?? '',
    };
  } catch {
    return null;
  }
}

/**
 * Clears the session cookie.
 */
export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * Fetches the full user profile from Firestore by UID.
 */
export async function getUserProfile(uid: string): Promise<AppUser | null> {
  const { adminDb } = await import('@/lib/firebase/admin');
  const doc = await adminDb.collection('users').doc(uid).get();
  if (!doc.exists) return null;
  return doc.data() as AppUser;
}

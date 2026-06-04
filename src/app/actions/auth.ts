'use server';

import { adminAuth, adminDb } from '@/lib/firebase/admin';
import { createSession } from '@/lib/auth/session';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

/**
 * Called after boss signs in with Google on the client.
 * Creates/upserts the boss user doc and sets the session cookie.
 */
export async function signInBoss(idToken: string): Promise<{ role: string }> {
  const decoded = await adminAuth.verifyIdToken(idToken);

  // Upsert user doc
  const userRef = adminDb.collection('users').doc(decoded.uid);
  const userSnap = await userRef.get();

  const role = userSnap.exists ? (userSnap.data()?.role ?? 'boss') : 'boss';

  await userRef.set(
    {
      uid: decoded.uid,
      email: decoded.email ?? '',
      displayName: decoded.name ?? '',
      photoURL: decoded.picture ?? '',
      role,
      createdAt: userSnap.exists ? userSnap.data()?.createdAt : Date.now(),
    },
    { merge: true }
  );

  // Set custom claims
  await adminAuth.setCustomUserClaims(decoded.uid, { role });

  await createSession(idToken);

  const cookieStore = await cookies();
  cookieStore.set('__role', role, {
    httpOnly: false,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 14 * 24 * 60 * 60,
  });

  return { role };
}

/**
 * Signs out the current user and destroys session.
 */
export async function signOut(): Promise<void> {
  const { destroySession } = await import('@/lib/auth/session');
  await destroySession();
  const cookieStore = await cookies();
  cookieStore.delete('__role');
  redirect('/auth');
}

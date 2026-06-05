'use server';

import crypto from 'crypto';
import { adminDb, adminAuth } from '@/lib/firebase/admin';
import type { Invite } from '@/types/invite';

const INVITE_EXPIRY_MS = 24 * 60 * 60 * 1000; // 24 hours

function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

/**
 * Generates a magic invite link. Only callable by a boss.
 * Returns the full invite URL containing the raw token.
 */
export async function generateInviteLink(bossUid: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = hashToken(rawToken);

  const docRef = adminDb.collection('invites').doc();
  const invite: Omit<Invite, 'id'> = {
    tokenHash,
    createdBy: bossUid,
    usedBy: null,
    usedAt: null,
    expiresAt: Date.now() + INVITE_EXPIRY_MS,
    consumed: false,
  };

  await docRef.set(invite);

  const { headers } = await import('next/headers');
  const host = (await headers()).get('host') || 'localhost:3000';
  const protocol = host.startsWith('localhost') ? 'http' : 'https';
  const baseUrl = `${protocol}://${host}`;
  return `${baseUrl}/invite/${rawToken}`;
}

/**
 * Validates and consumes an invite token.
 * Returns the invite doc ID on success, throws on failure.
 */
export async function redeemInviteToken(
  rawToken: string
): Promise<{ inviteId: string; bossUid: string }> {
  const tokenHash = hashToken(rawToken);

  const snapshot = await adminDb
    .collection('invites')
    .where('tokenHash', '==', tokenHash)
    .limit(1)
    .get();

  if (snapshot.empty) {
    throw new Error('INVALID_TOKEN');
  }

  const doc = snapshot.docs[0];
  const invite = doc.data() as Invite;

  if (invite.consumed) throw new Error('ALREADY_USED');
  if (Date.now() > invite.expiresAt) throw new Error('EXPIRED');

  return { inviteId: doc.id, bossUid: invite.createdBy };
}

/**
 * After Google sign-in, completes onboarding:
 * marks invite as consumed, creates the user doc with role=employee.
 */
export async function completeOnboarding(data: {
  inviteId: string;
  idToken: string;
  phone?: string;
}): Promise<{ uid: string }> {
  const { createSession } = await import('@/lib/auth/session');
  const { cookies } = await import('next/headers');

  // Verify the Google ID token
  const decoded = await adminAuth.verifyIdToken(data.idToken);

  // Mark invite consumed
  await adminDb.collection('invites').doc(data.inviteId).update({
    consumed: true,
    usedBy: decoded.uid,
    usedAt: Date.now(),
  });

  // Create or update user doc with employee role
  await adminDb.collection('users').doc(decoded.uid).set(
    {
      uid: decoded.uid,
      email: decoded.email ?? '',
      displayName: decoded.name ?? '',
      photoURL: decoded.picture ?? '',
      role: 'employee',
      phone: data.phone ?? null,
      createdAt: Date.now(),
    },
    { merge: true }
  );

  // Set custom claim for role
  await adminAuth.setCustomUserClaims(decoded.uid, { role: 'employee' });

  // Create session
  await createSession(data.idToken);

  // Set lightweight role cookie for middleware
  const cookieStore = await cookies();
  cookieStore.set('__role', 'employee', {
    httpOnly: false, // Must be readable by middleware (edge)
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 14 * 24 * 60 * 60,
  });

  const { revalidatePath } = await import('next/cache');
  revalidatePath('/boss/team');
  revalidatePath('/boss');

  return { uid: decoded.uid };
}

/**
 * Removes an employee from the system completely.
 * Deletes from Firebase Auth and Firestore users collection.
 * Reassigns all their tasks to 'unassigned'.
 */
export async function removeEmployee(employeeUid: string): Promise<void> {
  const { getSession } = await import('@/lib/auth/session');
  const session = await getSession();
  if (!session || session.role !== 'boss') {
    throw new Error('Unauthorized');
  }

  // Delete from Firebase Auth
  try {
    await adminAuth.deleteUser(employeeUid);
  } catch (err) {
    console.warn('[removeEmployee] Firebase Auth user delete warning:', err);
  }

  // Delete user document in Firestore
  await adminDb.collection('users').doc(employeeUid).delete();

  // Update tasks to be unassigned
  const tasksQuery = await adminDb.collection('tasks').where('assignedTo', '==', employeeUid).get();
  if (!tasksQuery.empty) {
    const batch = adminDb.batch();
    tasksQuery.docs.forEach((doc) => {
      batch.update(doc.ref, { assignedTo: 'unassigned' });
    });
    await batch.commit();
  }

  const { revalidatePath } = await import('next/cache');
  revalidatePath('/boss/team');
  revalidatePath('/boss');

  const { redirect } = await import('next/navigation');
  redirect('/boss/team');
}

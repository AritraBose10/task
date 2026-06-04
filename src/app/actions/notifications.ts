'use server';

import { adminDb } from '@/lib/firebase/admin';
import { revalidatePath } from 'next/cache';

export async function clearNotifications(uid: string): Promise<void> {
  if (!uid) return;
  await adminDb.collection('users').doc(uid).update({
    unreadNotifications: 0,
  });
  revalidatePath('/deck');
}

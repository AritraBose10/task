'use server';

import { adminDb } from '@/lib/firebase/admin';
import type { ActivityEntry, ActivityType } from '@/types/activity';
import { FieldValue } from 'firebase-admin/firestore';

/**
 * Logs an activity entry to a task's activity subcollection.
 */
export async function logActivity(
  taskId: string,
  entry: Omit<ActivityEntry, 'id' | 'createdAt'>
): Promise<void> {
  await adminDb
    .collection('tasks')
    .doc(taskId)
    .collection('activity')
    .add({
      ...entry,
      createdAt: Date.now(),
    });
}

/**
 * Adds a text note to the task activity feed.
 */
export async function addActivityNote(data: {
  taskId: string;
  content: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  await logActivity(data.taskId, {
    type: 'note' as ActivityType,
    actorUid: data.actorUid,
    actorName: data.actorName,
    content: data.content,
    metadata: {},
  });
}

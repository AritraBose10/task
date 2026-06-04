'use server';

import { z } from 'zod';
import { adminDb } from '@/lib/firebase/admin';
import { logActivity } from '@/app/actions/activity';
import { revalidatePath } from 'next/cache';
import type { Subtask, Task } from '@/types/task';

const proofUrlSchema = z.string().url('Proof of Work must be a valid URL').optional();

export async function addSubtask(data: {
  taskId: string;
  label: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const taskRef = adminDb.collection('tasks').doc(data.taskId);
  const taskSnap = await taskRef.get();
  if (!taskSnap.exists) throw new Error('Task not found');

  const task = taskSnap.data() as Task;
  const addedAfterLock = task.scopeLocked;

  const subtaskRef = taskRef.collection('subtasks').doc();
  const subtask: Omit<Subtask, 'id'> = {
    label: data.label,
    completed: false,
    proofOfWork: null,
    addedAfterLock,
    completedAt: null,
    createdAt: Date.now(),
  };

  await subtaskRef.set(subtask);

  await logActivity(data.taskId, {
    type: 'subtask_added',
    actorUid: data.actorUid,
    actorName: data.actorName,
    content: `${addedAfterLock ? '[SCOPE+] ' : ''}Added subtask: "${data.label}"`,
    metadata: { addedAfterLock, subtaskId: subtaskRef.id },
  });

  revalidatePath(`/deck/tasks/${data.taskId}`);
}

export async function completeSubtask(data: {
  taskId: string;
  subtaskId: string;
  proofUrl?: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  // Validate proof URL if provided
  const parsed = proofUrlSchema.safeParse(data.proofUrl || undefined);
  if (data.proofUrl && !parsed.success) {
    throw new Error(parsed.error.issues[0].message);
  }

  const subtaskRef = adminDb
    .collection('tasks')
    .doc(data.taskId)
    .collection('subtasks')
    .doc(data.subtaskId);

  await subtaskRef.update({
    completed: true,
    proofOfWork: data.proofUrl ?? null,
    completedAt: Date.now(),
  });

  await logActivity(data.taskId, {
    type: 'subtask_completed',
    actorUid: data.actorUid,
    actorName: data.actorName,
    content: `Completed subtask${data.proofUrl ? ` — Proof: ${data.proofUrl}` : ''}`,
    metadata: { subtaskId: data.subtaskId, proofUrl: data.proofUrl ?? null },
  });

  revalidatePath(`/deck/tasks/${data.taskId}`);
}

export async function uncompleteSubtask(data: {
  taskId: string;
  subtaskId: string;
}): Promise<void> {
  const subtaskRef = adminDb
    .collection('tasks')
    .doc(data.taskId)
    .collection('subtasks')
    .doc(data.subtaskId);

  await subtaskRef.update({
    completed: false,
    proofOfWork: null,
    completedAt: null,
  });

  revalidatePath(`/deck/tasks/${data.taskId}`);
}

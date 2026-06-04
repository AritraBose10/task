'use server';

import { adminDb } from '@/lib/firebase/admin';
import { sendBlockerEmail } from '@/lib/resend/client';
import { logActivity } from '@/app/actions/activity';
import { revalidatePath } from 'next/cache';
import type { Task } from '@/types/task';
import type { AppUser } from '@/types/user';

export async function triggerBlockerFlare(data: {
  taskId: string;
  actorUid: string;
  actorName: string;
  actorEmail: string;
  note?: string;
}): Promise<void> {
  const taskRef = adminDb.collection('tasks').doc(data.taskId);
  const taskSnap = await taskRef.get();
  if (!taskSnap.exists) throw new Error('Task not found');

  const task = taskSnap.data() as Task;

  await taskRef.update({ blockerFlareActive: true, updatedAt: Date.now() });

  await logActivity(data.taskId, {
    type: 'blocker_flare',
    actorUid: data.actorUid,
    actorName: data.actorName,
    content: `🔴 BLOCKER FLARE triggered${data.note ? `: "${data.note}"` : ''}`,
    metadata: { note: data.note ?? null },
  });

  // Send email to boss via Resend
  try {
    await sendBlockerEmail({
      taskId: data.taskId,
      taskTitle: task.title,
      employeeName: data.actorName,
      employeeEmail: data.actorEmail,
      note: data.note,
    });
  } catch (err) {
    // Log email failure but don't fail the action — the flare is already set
    console.error('[Blocker Flare] Email failed:', err);
  }

  revalidatePath('/boss');
  revalidatePath(`/boss/tasks/${data.taskId}`);
  revalidatePath(`/deck/tasks/${data.taskId}`);
}

export async function clearBlockerFlare(data: {
  taskId: string;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const taskRef = adminDb.collection('tasks').doc(data.taskId);
  await taskRef.update({ blockerFlareActive: false, updatedAt: Date.now() });

  await logActivity(data.taskId, {
    type: 'blocker_cleared',
    actorUid: data.actorUid,
    actorName: data.actorName,
    content: 'Blocker cleared by boss.',
    metadata: {},
  });

  revalidatePath('/boss');
  revalidatePath(`/boss/tasks/${data.taskId}`);
  revalidatePath(`/deck/tasks/${data.taskId}`);
}

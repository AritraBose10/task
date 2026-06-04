'use server';

import { adminDb } from '@/lib/firebase/admin';
import { generateSubtasks } from '@/lib/groq/client';
import { logActivity } from '@/app/actions/activity';
import { revalidatePath } from 'next/cache';
import type { Task, TaskStatus, TaskPriority } from '@/types/task';
import type { Subtask } from '@/types/task';

// Valid status transitions: { from: [allowed tos] }
const TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
  todo: ['in_progress'],
  in_progress: ['blocked', 'in_review'],
  blocked: ['in_progress'],
  in_review: ['approved', 'rejected'],
  approved: [],
  rejected: ['in_progress'],
};

export async function createTask(data: {
  title: string;
  description: string;
  assignedTo: string;
  assignedByUid: string;
  assignedByName: string;
  priority: TaskPriority;
  dueDate: number | null;
  generateAI?: boolean;
}): Promise<string> {
  const taskRef = adminDb.collection('tasks').doc();
  const now = Date.now();

  const task: Omit<Task, 'id'> = {
    title: data.title,
    description: data.description,
    assignedTo: data.assignedTo,
    assignedBy: data.assignedByUid,
    status: 'todo',
    priority: data.priority,
    dueDate: data.dueDate,
    blockerFlareActive: false,
    scopeLocked: false,
    createdAt: now,
    updatedAt: now,
  };

  await taskRef.set(task);

  let subtaskLabels: string[] = [];
  if (data.generateAI !== false) {
    // Generate subtasks via Groq
    subtaskLabels = await generateSubtasks(data.description);
    const subtaskBatch = adminDb.batch();

    for (const label of subtaskLabels) {
      const subtaskRef = taskRef.collection('subtasks').doc();
      const subtask: Omit<Subtask, 'id'> = {
        label,
        completed: false,
        proofOfWork: null,
        addedAfterLock: false,
        completedAt: null,
        createdAt: now,
      };
      subtaskBatch.set(subtaskRef, subtask);
    }

    await subtaskBatch.commit();
  }

  await logActivity(taskRef.id, {
    type: 'task_created',
    actorUid: data.assignedByUid,
    actorName: data.assignedByName,
    content: `Task created and assigned with ${subtaskLabels.length} AI-generated subtasks.`,
    metadata: { priority: data.priority, dueDate: data.dueDate },
  });

  revalidatePath('/boss/tasks');
  return taskRef.id;
}

export async function updateTaskStatus(data: {
  taskId: string;
  newStatus: TaskStatus;
  actorUid: string;
  actorName: string;
}): Promise<void> {
  const taskRef = adminDb.collection('tasks').doc(data.taskId);
  const taskSnap = await taskRef.get();
  if (!taskSnap.exists) throw new Error('Task not found');

  const task = taskSnap.data() as Task;
  const allowed = TRANSITIONS[task.status] ?? [];

  if (!allowed.includes(data.newStatus)) {
    throw new Error(`Invalid transition: ${task.status} → ${data.newStatus}`);
  }

  const updates: Partial<Task> = {
    status: data.newStatus,
    updatedAt: Date.now(),
  };

  // Scope Lock activates when task leaves 'todo'
  if (task.status === 'todo' && data.newStatus === 'in_progress') {
    updates.scopeLocked = true;
  }

  await taskRef.update(updates);

  await logActivity(data.taskId, {
    type: 'status_change',
    actorUid: data.actorUid,
    actorName: data.actorName,
    content: `Status changed: ${task.status.replace('_', ' ')} → ${data.newStatus.replace('_', ' ')}`,
    metadata: { from: task.status, to: data.newStatus },
  });

  revalidatePath(`/boss/tasks/${data.taskId}`);
  revalidatePath(`/deck/tasks/${data.taskId}`);
  revalidatePath('/boss');
  revalidatePath('/deck');
}

export async function submitForReview(data: {
  taskId: string;
  employeeUid: string;
  employeeName: string;
}): Promise<void> {
  const taskRef = adminDb.collection('tasks').doc(data.taskId);
  const taskSnap = await taskRef.get();
  if (!taskSnap.exists) throw new Error('Task not found');

  const task = taskSnap.data() as Task;

  if (task.assignedTo !== data.employeeUid) throw new Error('Not authorized');
  if (task.status !== 'in_progress') throw new Error('Task not in progress');

  // Verify all required (non-scope-locked) subtasks are complete
  const subtasksSnap = await taskRef.collection('subtasks').get();
  const allRequired = subtasksSnap.docs.filter((d) => !d.data().addedAfterLock);
  const incomplete = allRequired.filter((d) => !d.data().completed);

  if (incomplete.length > 0) {
    throw new Error(`${incomplete.length} required subtask(s) incomplete`);
  }

  await taskRef.update({ status: 'in_review', updatedAt: Date.now() });

  await logActivity(data.taskId, {
    type: 'approval_submitted',
    actorUid: data.employeeUid,
    actorName: data.employeeName,
    content: 'Task submitted for boss review.',
    metadata: {},
  });

  revalidatePath('/boss');
  revalidatePath(`/deck/tasks/${data.taskId}`);
}

export async function approveTask(data: {
  taskId: string;
  bossUid: string;
  bossName: string;
}): Promise<void> {
  const taskRef = adminDb.collection('tasks').doc(data.taskId);
  await taskRef.update({ status: 'approved', updatedAt: Date.now() });

  await logActivity(data.taskId, {
    type: 'task_approved',
    actorUid: data.bossUid,
    actorName: data.bossName,
    content: 'Task approved by boss.',
    metadata: {},
  });

  revalidatePath('/boss');
  revalidatePath(`/boss/tasks/${data.taskId}`);
}

export async function rejectTask(data: {
  taskId: string;
  bossUid: string;
  bossName: string;
  note: string;
}): Promise<void> {
  const taskRef = adminDb.collection('tasks').doc(data.taskId);
  const taskSnap = await taskRef.get();
  if (!taskSnap.exists) throw new Error('Task not found');
  const task = taskSnap.data() as Task;

  await taskRef.update({ status: 'rejected', updatedAt: Date.now() });

  // Increment employee's notification count
  const { FieldValue } = await import('firebase-admin/firestore');
  await adminDb.collection('users').doc(task.assignedTo).update({
    unreadNotifications: FieldValue.increment(1)
  });

  await logActivity(data.taskId, {
    type: 'task_rejected',
    actorUid: data.bossUid,
    actorName: data.bossName,
    content: `Task rejected. Reason: ${data.note}`,
    metadata: { note: data.note },
  });

  revalidatePath('/boss');
  revalidatePath(`/boss/tasks/${data.taskId}`);
  revalidatePath('/deck');
}

export async function reassignTask(data: {
  taskId: string;
  newAssigneeUid: string;
  newAssigneeName: string;
  bossUid: string;
  bossName: string;
}): Promise<void> {
  const taskRef = adminDb.collection('tasks').doc(data.taskId);
  const taskSnap = await taskRef.get();
  if (!taskSnap.exists) throw new Error('Task not found');
  const task = taskSnap.data() as Task;

  const oldAssigneeSnap = await adminDb.collection('users').doc(task.assignedTo).get();
  const oldAssigneeName = oldAssigneeSnap.data()?.displayName || oldAssigneeSnap.data()?.email || task.assignedTo;

  await taskRef.update({
    assignedTo: data.newAssigneeUid,
    updatedAt: Date.now(),
  });

  await logActivity(data.taskId, {
    type: 'status_change',
    actorUid: data.bossUid,
    actorName: data.bossName,
    content: `Task reassigned from ${oldAssigneeName} to ${data.newAssigneeName}.`,
    metadata: { fromUid: task.assignedTo, toUid: data.newAssigneeUid },
  });

  revalidatePath('/boss');
  revalidatePath(`/boss/tasks/${data.taskId}`);
  revalidatePath('/deck');
  revalidatePath(`/deck/tasks/${data.taskId}`);
}


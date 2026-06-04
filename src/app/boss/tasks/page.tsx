export const dynamic = 'force-dynamic';
import { adminDb } from '@/lib/firebase/admin';
import { getSession } from '@/lib/auth/session';
import { TasksClient } from './TasksClient';
import type { Task } from '@/types/task';
import type { AppUser } from '@/types/user';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'All Tasks — Boss' };

export default async function BossTasksPage() {
  const session = await getSession();

  const [tasksSnap, usersSnap] = await Promise.all([
    adminDb.collection('tasks').orderBy('createdAt', 'desc').get(),
    adminDb.collection('users').where('role', '==', 'employee').get(),
  ]);

  const tasks = tasksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Task));
  const employees = usersSnap.docs.map((d) => d.data() as AppUser);

  // Get boss profile for name
  const bossSnap = await adminDb.collection('users').doc(session!.uid).get();
  const bossName = bossSnap.data()?.displayName ?? 'Boss';

  return (
    <TasksClient
      tasks={tasks}
      employees={employees}
      bossUid={session!.uid}
      bossName={bossName}
    />
  );
}

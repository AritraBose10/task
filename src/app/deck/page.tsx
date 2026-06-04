export const dynamic = 'force-dynamic';
import { getSession } from '@/lib/auth/session';
import { adminDb } from '@/lib/firebase/admin';
import { DeckKanban } from './DeckKanban';
import type { Task } from '@/types/task';
import type { AppUser } from '@/types/user';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Execution Deck' };

export default async function DeckPage() {
  const session = await getSession();

  const [tasksSnap, userSnap] = await Promise.all([
    adminDb
      .collection('tasks')
      .where('assignedTo', '==', session!.uid)
      .orderBy('createdAt', 'desc')
      .get(),
    adminDb.collection('users').doc(session!.uid).get(),
  ]);

  const tasks = tasksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Task));
  const user = userSnap.data() as AppUser;
  const employeeName = user?.displayName || user?.email || 'Employee';

  return (
    <div>
      <div className="page-header">
        <p className="label" style={{ marginBottom: 4 }}>EMPLOYEE · EXECUTION DECK</p>
        <h1 className="heading-xl">My Tasks</h1>
      </div>
      <DeckKanban
        tasks={tasks}
        employeeUid={session!.uid}
        employeeName={employeeName}
      />
    </div>
  );
}

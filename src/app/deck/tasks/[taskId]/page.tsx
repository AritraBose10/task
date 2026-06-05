export const dynamic = 'force-dynamic';
import { adminDb } from '@/lib/firebase/admin';
import { getSession } from '@/lib/auth/session';
import { redirect, notFound } from 'next/navigation';
import { StatusBadge, PriorityBadge, BlockerBadge, ScopeBadge } from '@/components/ui/Badge';
import { ActivityFeed } from '@/components/ActivityFeed';
import { SubtaskChecklist } from '@/components/SubtaskChecklist';
import { BlockerFlareButton } from '@/components/BlockerFlareButton';
import { EmployeeTaskControls } from './EmployeeTaskControls';
import type { Task, Subtask } from '@/types/task';
import type { AppUser } from '@/types/user';
import type { ActivityEntry } from '@/types/activity';
import Link from 'next/link';

export async function generateMetadata({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const doc = await adminDb.collection('tasks').doc(taskId).get();
  return { title: doc.exists ? `${doc.data()?.title} — Deck` : 'Task Not Found' };
}

export default async function DeckTaskDetailPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const { taskId } = await params;
  const session = await getSession();
  if (!session || session.role !== 'employee') redirect('/auth');

  const taskSnap = await adminDb.collection('tasks').doc(taskId).get();
  if (!taskSnap.exists) notFound();

  const task = { id: taskSnap.id, ...taskSnap.data() } as Task;

  // Guard: employee can only view their own tasks
  if (task.assignedTo !== session.uid) redirect('/deck');

  const userSnap = await adminDb.collection('users').doc(session.uid).get();
  const user = userSnap.data() as AppUser;

  // Subtask snapshot for server-side progress
  const [subtasksSnap, activitySnap] = await Promise.all([
    adminDb.collection('tasks').doc(taskId).collection('subtasks').get(),
    adminDb.collection('tasks').doc(taskId).collection('activity').orderBy('createdAt', 'desc').get()
  ]);
  const subtasks = subtasksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Subtask));
  const activityEntries = activitySnap.docs.map((d) => ({ id: d.id, ...d.data() } as ActivityEntry));
  const required = subtasks.filter((s) => !s.addedAfterLock);
  const done = required.filter((s) => s.completed).length;
  const scopeCount = subtasks.filter((s) => s.addedAfterLock).length;
  const allRequiredDone = required.length > 0 && done === required.length;

  const canSubmit = task.status === 'in_progress' && allRequiredDone;

  return (
    <div>
      {/* Back nav */}
      <div style={{ marginBottom: 16 }}>
        <Link
          href="/deck"
          style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gray-mid)', textDecoration: 'none', letterSpacing: 1 }}
        >
          ← MY TASKS
        </Link>
      </div>

      {/* Task header */}
      <div
        className={task.blockerFlareActive ? 'blocker-active' : ''}
        style={{
          background: 'var(--white)',
          border: 'var(--border)',
          padding: '20px',
          marginBottom: 20,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, flexWrap: 'wrap' }}>
              <StatusBadge status={task.status} />
              <PriorityBadge priority={task.priority} />
              {task.blockerFlareActive && <BlockerBadge />}
              {scopeCount > 0 && <ScopeBadge />}
            </div>
            <h1 className="heading-xl">{task.title}</h1>
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gray-mid)', marginTop: 8, lineHeight: 1.6 }}>
              {task.description}
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 140 }}>
            {task.dueDate && (
              <div>
                <p className="label">Due Date</p>
                <p style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 13,
                  color: task.dueDate < Date.now() ? 'var(--red-alert)' : 'var(--navy)',
                  fontWeight: 700,
                  marginTop: 4,
                }}>
                  {new Date(task.dueDate).toLocaleDateString()}
                </p>
              </div>
            )}
            <div>
              <p className="label">Progress</p>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, marginTop: 4 }}>
                {done}/{required.length} done
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Rejected notice */}
      {task.status === 'rejected' && (
        <div
          style={{
            background: 'var(--red-alert-bg)',
            border: 'var(--border-red)',
            padding: '12px 16px',
            marginBottom: 16,
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: 'var(--red-alert)',
          }}
        >
          ✕ This task was rejected by your boss. Check the activity feed for feedback, then continue working.
        </div>
      )}

      {/* In review notice */}
      {task.status === 'in_review' && (
        <div
          style={{
            background: 'rgba(255,215,0,0.08)',
            border: 'var(--border-gold)',
            padding: '12px 16px',
            marginBottom: 16,
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: 'var(--gold-dim)',
            fontWeight: 700,
          }}
        >
          ★ Submitted for review — awaiting boss approval.
        </div>
      )}

      {/* Approved notice */}
      {task.status === 'approved' && (
        <div
          style={{
            background: 'rgba(52,199,89,0.08)',
            border: '2px solid var(--green-ok)',
            padding: '12px 16px',
            marginBottom: 16,
            fontFamily: 'var(--font-mono)',
            fontSize: 12,
            color: 'var(--green-ok)',
            fontWeight: 700,
          }}
        >
          ✓ Task approved! Great work.
        </div>
      )}

      <div className="detail-grid">
        {/* Left column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Status controls */}
          <div className="card">
            <div className="card-header">
              <p className="heading-md">Task Controls</p>
            </div>
            <EmployeeTaskControls
              taskId={taskId}
              currentStatus={task.status}
              employeeUid={session.uid}
              employeeName={user.displayName || user.email}
              canSubmit={canSubmit}
            />
          </div>

          {/* Blocker Flare */}
          {['in_progress', 'blocked'].includes(task.status) && (
            <BlockerFlareButton
              taskId={taskId}
              actorUid={session.uid}
              actorName={user.displayName || user.email}
              actorEmail={user.email}
              isActive={task.blockerFlareActive}
            />
          )}

          {/* Subtasks */}
          <div className="card">
            <div className="card-header">
              <p className="heading-md">Subtasks</p>
              {task.scopeLocked && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--gold-dim)', letterSpacing: 1, textTransform: 'uppercase' }}>
                  SCOPE LOCKED
                </span>
              )}
            </div>
            <SubtaskChecklist
              taskId={taskId}
              isEmployee={true}
              isLocked={task.scopeLocked}
              currentUserUid={session.uid}
              currentUserName={user.displayName || user.email}
              taskStatus={task.status}
              initialSubtasks={subtasks}
            />
          </div>
        </div>

        {/* Right: Activity Feed */}
        <div className="card">
          <div className="card-header">
            <p className="heading-md">Activity Feed</p>
          </div>
          <ActivityFeed
            taskId={taskId}
            currentUserUid={session.uid}
            currentUserName={user.displayName || user.email}
            initialEntries={activityEntries}
          />
        </div>
      </div>
    </div>
  );
}

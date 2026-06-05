export const dynamic = 'force-dynamic';
import { adminDb } from '@/lib/firebase/admin';
import { getSession } from '@/lib/auth/session';
import { redirect, notFound } from 'next/navigation';
import { StatusBadge, PriorityBadge, BlockerBadge, ScopeBadge } from '@/components/ui/Badge';
import { ActivityFeed } from '@/components/ActivityFeed';
import { SubtaskChecklist } from '@/components/SubtaskChecklist';
import { approveTask, rejectTask } from '@/app/actions/tasks';
import { clearBlockerFlare } from '@/app/actions/blocker';
import { ReassignDropdown } from '@/components/ReassignDropdown';
import type { Task, Subtask } from '@/types/task';
import type { AppUser } from '@/types/user';
import type { ActivityEntry } from '@/types/activity';
import Link from 'next/link';

export async function generateMetadata({ params }: { params: Promise<{ taskId: string }> }) {
  const { taskId } = await params;
  const doc = await adminDb.collection('tasks').doc(taskId).get();
  return { title: doc.exists ? `${doc.data()?.title} — Boss` : 'Task Not Found' };
}

export default async function BossTaskDetailPage({
  params,
}: {
  params: Promise<{ taskId: string }>;
}) {
  const { taskId } = await params;
  const session = await getSession();
  if (!session || session.role !== 'boss') redirect('/auth');

  const [taskSnap, employeesSnap] = await Promise.all([
    adminDb.collection('tasks').doc(taskId).get(),
    adminDb.collection('users').where('role', '==', 'employee').get(),
  ]);

  if (!taskSnap.exists) notFound();

  const task = { id: taskSnap.id, ...taskSnap.data() } as Task;
  const employees = employeesSnap.docs.map((d) => d.data() as AppUser);
  const employee = employees.find((e) => e.uid === task.assignedTo);

  // Subtask count
  const [subtasksSnap, activitySnap] = await Promise.all([
    adminDb.collection('tasks').doc(taskId).collection('subtasks').get(),
    adminDb.collection('tasks').doc(taskId).collection('activity').orderBy('createdAt', 'desc').get()
  ]);
  const subtasks = subtasksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Subtask));
  const activityEntries = activitySnap.docs.map((d) => ({ id: d.id, ...d.data() } as ActivityEntry));
  const required = subtasks.filter((s) => !s.addedAfterLock);
  const done = required.filter((s) => s.completed).length;
  const scopeCount = subtasks.filter((s) => s.addedAfterLock).length;

  const bossSnap = await adminDb.collection('users').doc(session.uid).get();
  const bossName = bossSnap.data()?.displayName ?? 'Boss';

  return (
    <div>
      {/* Back nav */}
      <div style={{ marginBottom: 16 }}>
        <Link
          href="/boss/tasks"
          style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--gray-mid)', textDecoration: 'none', letterSpacing: 1 }}
        >
          ← ALL TASKS
        </Link>
      </div>

      {/* Task header */}
      <div className={`page-header ${task.blockerFlareActive ? 'blocker-active' : ''}`} style={{ padding: '20px', marginBottom: 0, border: 'var(--border)' }}>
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

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minWidth: 160 }}>
            <div>
              <p className="label">Assigned To</p>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, color: 'var(--navy)', fontWeight: 700, marginTop: 4, marginBottom: 8 }}>
                {employee?.displayName ?? employee?.email ?? task.assignedTo.slice(0, 10) + '…'}
              </p>
              <ReassignDropdown
                taskId={task.id}
                employees={employees}
                currentAssigneeId={task.assignedTo}
                bossUid={session.uid}
                bossName={bossName}
              />
            </div>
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
                {done}/{required.length} subtasks
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="detail-grid">
        {/* Left: Subtasks + Approval actions */}
        <div>
          {/* Approval actions */}
          {task.status === 'in_review' && (
            <div
              style={{
                background: 'rgba(255,215,0,0.08)',
                border: 'var(--border-gold)',
                padding: '16px 20px',
                marginBottom: 20,
              }}
            >
              <p
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  fontWeight: 700,
                  letterSpacing: 2,
                  color: 'var(--gold-dim)',
                  marginBottom: 12,
                }}
              >
                ★ AWAITING YOUR APPROVAL
              </p>
              <div style={{ display: 'flex', gap: 10 }}>
                <form action={async () => {
                  'use server';
                  await approveTask({ taskId, bossUid: session!.uid, bossName });
                }}>
                  <button type="submit" className="btn btn-gold" id="approve-btn">
                    ✓ APPROVE TASK
                  </button>
                </form>
                <RejectForm taskId={taskId} bossUid={session!.uid} bossName={bossName} />
              </div>
            </div>
          )}

          {/* Blocker controls */}
          {task.blockerFlareActive && (
            <div
              style={{
                background: 'var(--red-alert-bg)',
                border: 'var(--border-red)',
                padding: '12px 16px',
                marginBottom: 20,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--red-alert)', fontWeight: 700 }}>
                🔴 BLOCKER FLARE ACTIVE
              </span>
              <form action={async () => {
                'use server';
                await clearBlockerFlare({ taskId, actorUid: session!.uid, actorName: bossName });
              }}>
                <button type="submit" className="btn btn-ghost btn-sm" id="clear-blocker-btn">
                  CLEAR BLOCKER
                </button>
              </form>
            </div>
          )}

          {/* Subtasks (read-only for boss) */}
          <div className="card">
            <div className="card-header">
              <p className="heading-md">Subtasks</p>
            </div>
            <SubtaskChecklist
              taskId={taskId}
              isEmployee={false}
              isLocked={task.scopeLocked}
              currentUserUid={session!.uid}
              currentUserName={bossName}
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
            currentUserUid={session!.uid}
            currentUserName={bossName}
            initialEntries={activityEntries}
          />
        </div>
      </div>
    </div>
  );
}

// Inline reject form (server action needs to be defined in the module)
function RejectForm({
  taskId,
  bossUid,
  bossName,
}: {
  taskId: string;
  bossUid: string;
  bossName: string;
}) {
  async function handleReject(formData: FormData) {
    'use server';
    const note = formData.get('note') as string;
    await rejectTask({ taskId, bossUid, bossName, note: note || 'No reason provided.' });
  }

  return (
    <form action={handleReject} style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <input
        name="note"
        className="input"
        style={{ width: 200, fontSize: 12 }}
        placeholder="Rejection reason..."
      />
      <button type="submit" className="btn btn-danger btn-sm" id="reject-btn">
        ✕ REJECT
      </button>
    </form>
  );
}

export const dynamic = 'force-dynamic';

import { adminDb } from '@/lib/firebase/admin';
import { getSession } from '@/lib/auth/session';
import { redirect, notFound } from 'next/navigation';
import { StatusBadge, PriorityBadge, BlockerBadge } from '@/components/ui/Badge';
import { StatCard } from '@/components/ui/Card';
import { RemoveEmployeeButton } from '@/components/RemoveEmployeeButton';
import type { Task } from '@/types/task';
import type { AppUser } from '@/types/user';
import type { Metadata } from 'next';
import Link from 'next/link';

interface Props {
  params: Promise<{ employeeUid: string }>;
}

export async function generateMetadata({ params }: Props) {
  const { employeeUid } = await params;
  const doc = await adminDb.collection('users').doc(employeeUid).get();
  return { title: doc.exists ? `${doc.data()?.displayName || doc.data()?.email} — Profile` : 'Employee Not Found' };
}

export default async function EmployeeDetailPage({ params }: Props) {
  const { employeeUid } = await params;
  const session = await getSession();
  if (!session || session.role !== 'boss') redirect('/auth');

  // Fetch employee and tasks
  const [employeeSnap, tasksSnap] = await Promise.all([
    adminDb.collection('users').doc(employeeUid).get(),
    adminDb.collection('tasks').where('assignedTo', '==', employeeUid).orderBy('createdAt', 'desc').get(),
  ]);

  if (!employeeSnap.exists) {
    notFound();
  }

  const employee = employeeSnap.data() as AppUser;
  const tasks = tasksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Task));

  // Compute metrics
  const total = tasks.length;
  const activeTasks = tasks.filter((t) =>
    ['todo', 'in_progress', 'blocked', 'in_review'].includes(t.status)
  );
  const activeCount = activeTasks.length;
  const approvedCount = tasks.filter((t) => t.status === 'approved').length;
  const blockedCount = tasks.filter((t) => t.blockerFlareActive).length;

  const now = Date.now();
  const overdueCount = activeTasks.filter(
    (t) => t.dueDate && t.dueDate < now
  ).length;

  const approvedWithDueDate = tasks.filter(
    (t) => t.status === 'approved' && t.dueDate !== null
  );
  const onTime = approvedWithDueDate.filter((t) => t.updatedAt <= t.dueDate!).length;
  const onTimeRate =
    approvedWithDueDate.length > 0
      ? Math.round((onTime / approvedWithDueDate.length) * 100)
      : null;

  return (
    <div>
      {/* Back button */}
      <div style={{ marginBottom: 16 }}>
        <Link
          href="/boss/team"
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            color: 'var(--gray-mid)',
            textDecoration: 'none',
            letterSpacing: 1,
          }}
        >
          ← BACK TO TEAM
        </Link>
      </div>

      {/* Profile Header */}
      <div
        style={{
          border: 'var(--border)',
          background: 'var(--white)',
          padding: '24px',
          marginBottom: 24,
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          flexWrap: 'wrap',
        }}
      >
        <div
          style={{
            width: 64,
            height: 64,
            background: 'var(--navy)',
            color: 'var(--gold)',
            fontFamily: 'var(--font-mono)',
            fontWeight: 700,
            fontSize: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {(employee.displayName || employee.email)[0].toUpperCase()}
        </div>
        <div style={{ flex: 1, minWidth: 200 }}>
          <h1 className="heading-xl" style={{ fontSize: 24 }}>
            {employee.displayName || '—'}
          </h1>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gray-mid)', marginTop: 4 }}>
            {employee.email}
          </p>
          {employee.phone && (
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--navy)', marginTop: 4 }}>
              📞 {employee.phone}
            </p>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 12 }}>
          <span className="navy-tag" style={{ fontSize: 12, padding: '6px 12px' }}>
            EMPLOYEE PROFILE
          </span>
          <RemoveEmployeeButton
            employeeUid={employeeUid}
            employeeName={employee.displayName || employee.email}
          />
        </div>
      </div>

      {/* Metrics Stat Grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: 12,
          marginBottom: 24,
        }}
      >
        <StatCard label="Total Tasks" value={total} />
        <StatCard label="Active Tasks" value={activeCount} />
        <StatCard label="Approved" value={approvedCount} accent="green" />
        <StatCard label="Blockers Active" value={blockedCount} accent={blockedCount > 0 ? 'red' : undefined} />
        <StatCard label="Overdue" value={overdueCount} accent={overdueCount > 0 ? 'red' : undefined} />
        <StatCard
          label="On-Time Rate"
          value={onTimeRate !== null ? `${onTimeRate}%` : '—'}
          accent={onTimeRate !== null && onTimeRate >= 80 ? 'green' : onTimeRate !== null && onTimeRate < 50 ? 'red' : undefined}
        />
      </div>

      {/* Tasks Table */}
      <div className="card">
        <div className="card-header">
          <p className="heading-md">Assigned Tasks ({tasks.length})</p>
        </div>
        {tasks.length === 0 ? (
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gray-mid)', padding: '16px' }}>
            No tasks assigned to this employee.
          </p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="data-table">
              <thead>
                <tr>
                  <th>Task Title</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>Due Date</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((task) => (
                  <tr key={task.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: 'var(--navy)' }}>
                          {task.title}
                        </span>
                        {task.blockerFlareActive && <BlockerBadge />}
                      </div>
                    </td>
                    <td>
                      <StatusBadge status={task.status} />
                    </td>
                    <td>
                      <PriorityBadge priority={task.priority} />
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: task.dueDate && task.dueDate < now ? 'var(--red-alert)' : 'inherit' }}>
                      {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                    </td>
                    <td>
                      <Link
                        href={`/boss/tasks/${task.id}`}
                        className="btn btn-sm btn-ghost"
                        style={{ textDecoration: 'none' }}
                      >
                        VIEW →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

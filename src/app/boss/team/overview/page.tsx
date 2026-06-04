export const dynamic = 'force-dynamic';

import { adminDb } from '@/lib/firebase/admin';
import { getSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import { StatusBadge, PriorityBadge, BlockerBadge } from '@/components/ui/Badge';
import type { Task } from '@/types/task';
import type { AppUser } from '@/types/user';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Team Overview — Boss' };

export default async function TeamOverviewPage() {
  const session = await getSession();
  if (!session || session.role !== 'boss') redirect('/auth');

  // Fetch employees and tasks
  const [employeesSnap, tasksSnap] = await Promise.all([
    adminDb.collection('users').where('role', '==', 'employee').get(),
    adminDb.collection('tasks').get(),
  ]);

  const employees = employeesSnap.docs.map((d) => d.data() as AppUser);
  const tasks = tasksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Task));

  return (
    <div>
      <div className="page-header">
        <p className="label" style={{ marginBottom: 4 }}>BOSS · COMMAND CENTER</p>
        <h1 className="heading-xl">Team Task Overview</h1>
      </div>

      {employees.length === 0 ? (
        <div className="empty-state">
          <p>No employees registered. Go to Team & Invites to add members.</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {employees.map((emp) => {
            const empTasks = tasks.filter((t) => t.assignedTo === emp.uid);
            const todoCount = empTasks.filter((t) => t.status === 'todo').length;
            const inProgressCount = empTasks.filter((t) => t.status === 'in_progress').length;
            const blockedCount = empTasks.filter((t) => t.status === 'blocked' || t.blockerFlareActive).length;
            const inReviewCount = empTasks.filter((t) => t.status === 'in_review').length;
            const approvedCount = empTasks.filter((t) => t.status === 'approved').length;

            return (
              <details
                key={emp.uid}
                style={{
                  background: 'var(--white)',
                  border: 'var(--border)',
                  cursor: 'pointer',
                }}
                className="group"
              >
                <summary
                  style={{
                    padding: '16px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    listStyle: 'none',
                    userSelect: 'none',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                    <div
                      style={{
                        width: 36,
                        height: 36,
                        background: 'var(--navy)',
                        color: 'var(--gold)',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        fontSize: 14,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {(emp.displayName || emp.email)[0].toUpperCase()}
                    </div>
                    <div>
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 14, fontWeight: 700, color: 'var(--navy)' }}>
                        {emp.displayName || '—'}
                      </p>
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--gray-mid)', marginTop: 2 }}>
                        {emp.email}
                      </p>
                    </div>
                  </div>

                  {/* Summary pills */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, padding: '3px 8px', border: '1px solid var(--navy)', background: 'var(--off-white)', fontWeight: 600 }}>
                      TODO: {todoCount}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, padding: '3px 8px', border: '1px solid var(--navy)', background: 'rgba(255,215,0,0.15)', color: 'var(--gold-dim)', fontWeight: 600 }}>
                      DOING: {inProgressCount}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, padding: '3px 8px', border: '1px solid var(--red-alert)', background: 'var(--red-alert-bg)', color: 'var(--red-alert)', fontWeight: 600 }}>
                      BLOCKED: {blockedCount}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, padding: '3px 8px', border: '1px solid var(--navy)', background: 'rgba(52,199,89,0.1)', color: 'var(--green-ok)', fontWeight: 600 }}>
                      REVIEW: {inReviewCount}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, padding: '3px 8px', border: '1px solid var(--gray-light)', background: 'var(--gray-light)', color: 'var(--gray-mid)', fontWeight: 600 }}>
                      DONE: {approvedCount}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, marginLeft: 8, color: 'var(--navy)' }} className="group-open:rotate-180 transition-transform">
                      ▼
                    </span>
                  </div>
                </summary>

                <div
                  style={{
                    padding: '20px',
                    borderTop: '2px solid var(--navy)',
                    cursor: 'default',
                    background: 'var(--off-white)',
                  }}
                  onClick={(e) => e.stopPropagation()}
                >
                  {empTasks.length === 0 ? (
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gray-mid)' }}>
                      No tasks assigned to this employee.
                    </p>
                  ) : (
                    <div style={{ overflowX: 'auto' }}>
                      <table className="data-table" style={{ background: 'var(--white)' }}>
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
                          {empTasks.map((task) => (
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
                              <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: task.dueDate && task.dueDate < Date.now() ? 'var(--red-alert)' : 'inherit' }}>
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
              </details>
            );
          })}
        </div>
      )}
    </div>
  );
}

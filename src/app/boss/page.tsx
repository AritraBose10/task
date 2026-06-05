import { getSession } from '@/lib/auth/session';
import { adminDb } from '@/lib/firebase/admin';
import { StatCard } from '@/components/ui/Card';
import { StatusBadge, PriorityBadge, BlockerBadge } from '@/components/ui/Badge';
import Link from 'next/link';
import type { Task, TaskStatus } from '@/types/task';
import type { AppUser } from '@/types/user';
import type { Metadata } from 'next';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Command Center — Boss' };

async function getDashboardData() {
  const [tasksSnap, employeesSnap] = await Promise.all([
    adminDb.collection('tasks').get(),
    adminDb.collection('users').where('role', '==', 'employee').get(),
  ]);
  const tasks = tasksSnap.docs.map((d) => ({ id: d.id, ...d.data() } as Task));
  const employees = employeesSnap.docs.map((d) => d.data() as AppUser);

  const byStatus: Record<TaskStatus, number> = {
    todo: 0, in_progress: 0, blocked: 0,
    in_review: 0, approved: 0, rejected: 0,
  };
  tasks.forEach((t) => { byStatus[t.status]++; });

  const blocked = tasks.filter((t) => t.blockerFlareActive);
  const awaiting = tasks.filter((t) => t.status === 'in_review');
  const now = Date.now();
  const overdue = tasks.filter(
    (t) => t.dueDate && t.dueDate < now && !['approved'].includes(t.status)
  );

  return { tasks, byStatus, blocked, awaiting, overdue, employees };
}

export default async function BossDashboard() {
  const session = await getSession();
  const { byStatus, blocked, awaiting, overdue, tasks, employees } = await getDashboardData();

  const total = tasks.length;

  return (
    <div>
      {/* Page header */}
      <div className="page-header">
        <p className="label" style={{ marginBottom: 4 }}>BOSS · COMMAND CENTER</p>
        <h1 className="heading-xl">Dashboard</h1>
      </div>

      {/* Awaiting Approval Rail */}
      {awaiting.length > 0 && (
        <div className="approval-rail" style={{ marginBottom: 28 }}>
          <p className="approval-rail-header">
            ★ {awaiting.length} Task{awaiting.length > 1 ? 's' : ''} Awaiting Your Approval
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {awaiting.map((task) => (
              <Link
                key={task.id}
                href={`/boss/tasks/${task.id}`}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: 'var(--white)',
                  border: 'var(--border)',
                  padding: '10px 14px',
                  textDecoration: 'none',
                  color: 'inherit',
                  gap: 8,
                  flexWrap: 'wrap' as const,
                }}
              >
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: 'var(--navy)' }}>
                  {task.title}
                </span>
                <span className="btn btn-gold btn-sm" style={{ pointerEvents: 'none' }}>REVIEW →</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Blocked rail */}
      {blocked.length > 0 && (
        <div
          style={{
            background: 'var(--red-alert-bg)',
            border: '3px solid var(--red-alert)',
            padding: '16px 20px',
            marginBottom: 28,
          }}
        >
          <p
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: 2,
              textTransform: 'uppercase',
              color: 'var(--red-alert)',
              marginBottom: 12,
            }}
          >
            🔴 {blocked.length} Active Blocker{blocked.length > 1 ? 's' : ''}
          </p>
          {blocked.map((task) => (
            <Link
              key={task.id}
              href={`/boss/tasks/${task.id}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                background: 'var(--white)',
                border: '1px solid var(--red-alert)',
                padding: '10px 14px',
                marginBottom: 6,
                textDecoration: 'none',
                color: 'inherit',
              }}
            >
              <div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: 'var(--navy)' }}>
                  {task.title}
                </span>
              </div>
              <BlockerBadge />
            </Link>
          ))}
        </div>
      )}

      {/* Stat grid */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: 12,
          marginBottom: 32,
        }}
      >
        <StatCard label="Total Tasks" value={total} />
        <StatCard label="In Progress" value={byStatus.in_progress} />
        <StatCard label="Blocked" value={byStatus.blocked + blocked.length} accent={blocked.length > 0 ? 'red' : undefined} />
        <StatCard label="In Review" value={byStatus.in_review} accent={awaiting.length > 0 ? 'gold' : undefined} />
        <StatCard label="Approved" value={byStatus.approved} accent="green" />
        <StatCard label="Overdue" value={overdue.length} accent={overdue.length > 0 ? 'red' : undefined} />
      </div>

      {/* Team Workload Widget */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <p className="heading-md">Team Workload</p>
          <span className="label">ACTIVE TASKS</span>
        </div>
        {employees.length === 0 ? (
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gray-mid)', padding: '12px 16px' }}>
            No employees on the team yet.
          </p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {employees.map((emp, idx) => {
              const activeCount = tasks.filter(
                (t) => t.assignedTo === emp.uid && ['todo', 'in_progress', 'blocked', 'in_review'].includes(t.status)
              ).length;
              
              // Load level & color
              let level = 'Light';
              let color = 'var(--green-ok)';
              if (activeCount >= 3) {
                level = 'Heavy';
                color = 'var(--red-alert)';
              } else if (activeCount > 0) {
                level = 'Optimal';
                color = 'var(--gold)';
              }

              return (
                <Link
                  key={emp.uid}
                  href={`/boss/team/member/${emp.uid}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    flexWrap: 'wrap' as const,
                    borderBottom: idx < employees.length - 1 ? '1px solid var(--gray-light)' : 'none',
                    paddingBottom: idx < employees.length - 1 ? 12 : 0,
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div
                      style={{
                        width: 32,
                        height: 32,
                        background: 'var(--navy)',
                        color: 'var(--gold)',
                        fontFamily: 'var(--font-mono)',
                        fontWeight: 700,
                        fontSize: 12,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      {(emp.displayName || emp.email)[0].toUpperCase()}
                    </div>
                    <div>
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: 'var(--navy)' }}>
                        {emp.displayName || '—'}
                      </p>
                      <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--gray-mid)' }}>
                        {emp.email}
                      </p>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, justifyContent: 'flex-end' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', minWidth: '85px' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700 }}>
                        {activeCount} active
                      </span>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, fontWeight: 700, color }}>
                        {level.toUpperCase()}
                      </span>
                    </div>
                    <div className="progress-track" style={{ width: '80px', height: '8px' }}>
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min((activeCount / 5) * 100, 100)}%`,
                          background: color,
                        }}
                      />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Status breakdown bar */}
      <div className="card" style={{ marginBottom: 28 }}>
        <div className="card-header">
          <p className="heading-md">Status Breakdown</p>
        </div>
        {total === 0 ? (
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gray-mid)' }}>No tasks yet.</p>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {(Object.entries(byStatus) as [TaskStatus, number][]).map(([status, count]) => (
              <div key={status} style={{ display: 'grid', gridTemplateColumns: '80px 1fr 30px', alignItems: 'center', gap: 8 }}>
                <StatusBadge status={status} />
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: total > 0 ? `${(count / total) * 100}%` : '0%' }}
                  />
                </div>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700 }}>{count}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Overdue list */}
      {overdue.length > 0 && (
        <div className="card">
          <div className="card-header">
            <p className="heading-md" style={{ color: 'var(--red-alert)' }}>Overdue Tasks</p>
          </div>
          <table className="data-table">
            <thead>
              <tr>
                <th>Task</th>
                <th>Status</th>
                <th>Priority</th>
                <th>Due Date</th>
              </tr>
            </thead>
            <tbody>
              {overdue.map((task) => (
                <tr key={task.id}>
                  <td>
                    <Link href={`/boss/tasks/${task.id}`} style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--navy)', fontWeight: 700, textDecoration: 'none' }}>
                      {task.title}
                    </Link>
                  </td>
                  <td><StatusBadge status={task.status} /></td>
                  <td><PriorityBadge priority={task.priority} /></td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--red-alert)' }}>
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

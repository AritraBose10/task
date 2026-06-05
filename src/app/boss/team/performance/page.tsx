export const dynamic = 'force-dynamic';

import { adminDb } from '@/lib/firebase/admin';
import { getSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import type { Task } from '@/types/task';
import type { AppUser } from '@/types/user';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Performance Report — Boss' };

export default async function PerformanceReportPage() {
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
        <p className="label" style={{ marginBottom: 4 }}>BOSS · ANALYTICS</p>
        <h1 className="heading-xl">Employee Performance Report</h1>
      </div>

      <div className="card">
        <div className="card-header">
          <p className="heading-md">Key Performance Indicators</p>
        </div>

        {employees.length === 0 ? (
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gray-mid)', padding: '12px 16px' }}>
            No employee statistics available. Generate an invite link to register employees first.
          </p>
        ) : (
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th style={{ textAlign: 'center' }}>Total Assigned</th>
                <th style={{ textAlign: 'center' }}>Active</th>
                <th style={{ textAlign: 'center' }}>Approved</th>
                <th style={{ textAlign: 'center' }}>Active Blockers</th>
                <th style={{ textAlign: 'center' }}>On-Time Rate</th>
                <th>Performance Status</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => {
                const empTasks = tasks.filter((t) => t.assignedTo === emp.uid);
                const total = empTasks.length;
                const active = empTasks.filter((t) =>
                  ['todo', 'in_progress', 'blocked', 'in_review'].includes(t.status)
                ).length;
                const approved = empTasks.filter((t) => t.status === 'approved').length;
                const activeBlockers = empTasks.filter((t) => t.blockerFlareActive).length;

                // On-time calculation: of the approved tasks that had a due date, how many were approved on or before the due date?
                const approvedWithDueDate = empTasks.filter(
                  (t) => t.status === 'approved' && t.dueDate !== null
                );
                const onTime = approvedWithDueDate.filter(
                  (t) => t.updatedAt <= t.dueDate!
                ).length;

                const onTimeRate =
                  approvedWithDueDate.length > 0
                    ? Math.round((onTime / approvedWithDueDate.length) * 100)
                    : null;

                // Status label and color
                let perfStatus = 'Awaiting Data';
                let perfColor = 'var(--gray-mid)';
                if (onTimeRate !== null) {
                  if (onTimeRate >= 80) {
                    perfStatus = 'Excellent';
                    perfColor = 'var(--green-ok)';
                  } else if (onTimeRate >= 50) {
                    perfStatus = 'Needs Improvement';
                    perfColor = 'var(--gold)';
                  } else {
                    perfStatus = 'Critical Attention';
                    perfColor = 'var(--red-alert)';
                  }
                } else if (approved > 0) {
                  perfStatus = 'Optimal (No Due Dates)';
                  perfColor = 'var(--green-ok)';
                }

                return (
                  <tr key={emp.uid}>
                    <td>
                      <Link href={`/boss/team/member/${emp.uid}`} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none', color: 'inherit' }}>
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            background: 'var(--navy)',
                            color: 'var(--gold)',
                            fontFamily: 'var(--font-mono)',
                            fontWeight: 700,
                            fontSize: 11,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          {(emp.displayName || emp.email)[0].toUpperCase()}
                        </div>
                        <div>
                          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, color: 'var(--navy)' }}>
                            {emp.displayName || '—'}
                          </p>
                          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--gray-mid)' }}>
                            {emp.email}
                          </p>
                        </div>
                      </Link>
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, textAlign: 'center' }}>
                      {total}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, textAlign: 'center' }}>
                      {active}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, textAlign: 'center', color: 'var(--green-ok)' }}>
                      {approved}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, textAlign: 'center', color: activeBlockers > 0 ? 'var(--red-alert)' : 'inherit' }}>
                      {activeBlockers} {activeBlockers > 0 && '🚨'}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 12, fontWeight: 700, textAlign: 'center' }}>
                      {onTimeRate !== null ? `${onTimeRate}%` : '—'}
                    </td>
                    <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, fontWeight: 700, color: perfColor }}>
                      ● {perfStatus.toUpperCase()}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

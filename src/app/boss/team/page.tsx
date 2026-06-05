export const dynamic = 'force-dynamic';
import { adminDb } from '@/lib/firebase/admin';
import { getSession } from '@/lib/auth/session';
import { InviteLinkGenerator } from '@/components/InviteLinkGenerator';
import type { AppUser } from '@/types/user';
import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Team — Boss' };

export default async function BossTeamPage() {
  const session = await getSession();

  const employeesSnap = await adminDb
    .collection('users')
    .where('role', '==', 'employee')
    .get();
  const employees = employeesSnap.docs.map((d) => d.data() as AppUser);

  return (
    <div>
      <div className="page-header">
        <p className="label" style={{ marginBottom: 4 }}>BOSS · TEAM</p>
        <h1 className="heading-xl">Team & Invites</h1>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, alignItems: 'start' }}>
        {/* Invite generator */}
        <div>
          <p className="heading-md" style={{ marginBottom: 16 }}>Generate Invite Link</p>
          <InviteLinkGenerator bossUid={session!.uid} />
        </div>

        {/* Employee list */}
        <div>
          <p className="heading-md" style={{ marginBottom: 16 }}>
            Current Team ({employees.length})
          </p>
          {employees.length === 0 ? (
            <div className="empty-state">
              <p>No employees yet. Generate an invite link to bring in your first team member.</p>
            </div>
          ) : (
            <div style={{ border: 'var(--border)', background: 'var(--white)' }}>
              {employees.map((emp, i) => (
                <Link
                  key={emp.uid}
                  href={`/boss/team/member/${emp.uid}`}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '40px 1fr auto',
                    alignItems: 'center',
                    gap: 12,
                    padding: '12px 16px',
                    borderBottom: i < employees.length - 1 ? '1px solid var(--gray-light)' : 'none',
                    textDecoration: 'none',
                    color: 'inherit',
                  }}
                >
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
                      flexShrink: 0,
                    }}
                  >
                    {(emp.displayName || emp.email)[0].toUpperCase()}
                  </div>
                  <div>
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: 13, fontWeight: 700, color: 'var(--navy)' }}>
                      {emp.displayName || '—'}
                    </p>
                    <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--gray-mid)', marginTop: 2 }}>
                      {emp.email}
                    </p>
                  </div>
                  <span className="navy-tag" style={{ pointerEvents: 'none' }}>EMPLOYEE</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

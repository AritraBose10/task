export const dynamic = 'force-dynamic';
import { getSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import { signOut } from '@/app/actions/auth';
import Link from 'next/link';
import { adminDb } from '@/lib/firebase/admin';
import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Execution Deck — Employee' };

import { MobileHeader } from '@/components/MobileHeader';
import { NotificationBell } from '@/components/NotificationBell';

export default async function DeckLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== 'employee') redirect('/auth');

  const userSnap = await adminDb.collection('users').doc(session.uid).get();
  const user = userSnap.data();
  const userName = user?.displayName || user?.email || 'Employee';

  return (
    <div>
      <MobileHeader role="employee" userName={userName} />
      <div className="app-shell">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: 3,
              color: 'var(--gold)',
              textTransform: 'uppercase',
            }}
          >
            ▶ COMMAND
          </div>
          <div
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 9,
              color: 'rgba(255,255,255,0.35)',
              letterSpacing: 2,
              marginTop: 4,
              textTransform: 'uppercase',
            }}
          >
            Execution Deck
          </div>
        </div>

        {/* User info */}
        {user && (
          <div
            style={{
              padding: '12px 20px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
            }}
          >
            <div>
              <div
                style={{
                  width: 32,
                  height: 32,
                  background: 'var(--gold)',
                  color: 'var(--navy)',
                  fontFamily: 'var(--font-mono)',
                  fontWeight: 700,
                  fontSize: 14,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 8,
                }}
              >
                {(user.displayName || user.email)[0].toUpperCase()}
              </div>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--white)', fontWeight: 700 }}>
                {user.displayName}
              </p>
              <p style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'rgba(255,255,255,0.35)', marginTop: 2, letterSpacing: 1 }}>
                EMPLOYEE
              </p>
            </div>
            <NotificationBell uid={session.uid} count={user.unreadNotifications || 0} />
          </div>
        )}

        <nav className="sidebar-nav">
          <Link href="/deck" className="nav-link" id="nav-deck">
            <span>◼</span> My Tasks
          </Link>
        </nav>

        <div style={{ padding: '16px 20px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
          <form action={signOut}>
            <button
              type="submit"
              className="btn btn-ghost btn-sm"
              style={{
                width: '100%',
                color: 'rgba(255,255,255,0.45)',
                borderColor: 'rgba(255,255,255,0.2)',
              }}
            >
              SIGN OUT
            </button>
          </form>
        </div>
      </aside>

      {/* Main */}
      <main className="main-content">{children}</main>
    </div>
    </div>
  );
}

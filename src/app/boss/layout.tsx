export const dynamic = 'force-dynamic';
import { getSession } from '@/lib/auth/session';
import { redirect } from 'next/navigation';
import { signOut } from '@/app/actions/auth';
import Link from 'next/link';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Command Center — Boss',
};

import { MobileHeader } from '@/components/MobileHeader';
import { adminDb } from '@/lib/firebase/admin';

export default async function BossLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session || session.role !== 'boss') redirect('/auth');

  const userSnap = await adminDb.collection('users').doc(session.uid).get();
  const user = userSnap.data();
  const userName = user?.displayName || user?.email || 'Boss';

  return (
    <div>
      <MobileHeader role="boss" userName={userName} />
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
            Boss Mode
          </div>
        </div>

        <nav className="sidebar-nav">
          <Link href="/boss" className="nav-link" id="nav-dashboard">
            <span>◼</span> Dashboard
          </Link>
          <Link href="/boss/tasks" className="nav-link" id="nav-tasks">
            <span>≡</span> All Tasks
          </Link>
          <Link href="/boss/team" className="nav-link" id="nav-team">
            <span>◈</span> Team & Invites
          </Link>
          <Link href="/boss/team/overview" className="nav-link" id="nav-team-overview" style={{ paddingLeft: 32, fontSize: 12 }}>
            <span>↳</span> Team Overview
          </Link>
          <Link href="/boss/team/performance" className="nav-link" id="nav-team-performance" style={{ paddingLeft: 32, fontSize: 12 }}>
            <span>↳</span> Performance Report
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

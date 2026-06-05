'use client';

import { useState } from 'react';
import Link from 'next/link';
import { SignOutButton } from '@/components/SignOutButton';

interface MobileHeaderProps {
  role: 'boss' | 'employee';
  userName?: string;
}

export function MobileHeader({ role, userName }: MobileHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="mobile-header">
      <div className="mobile-header-bar">
        <div>
          <div className="mobile-logo">▶ COMMAND</div>
          <div className="mobile-sublogo">
            {role === 'boss' ? 'Boss Mode' : 'Execution Deck'}
          </div>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="mobile-menu-toggle"
          aria-label="Toggle Navigation"
        >
          {isOpen ? '✕' : '☰'}
        </button>
      </div>

      {isOpen && (
        <div className="mobile-menu-dropdown">
          {userName && (
            <div className="mobile-menu-user">
              <div className="mobile-menu-user-avatar">
                {userName[0].toUpperCase()}
              </div>
              <div>
                <p className="mobile-menu-username">{userName}</p>
                <p className="mobile-menu-role">
                  {role === 'boss' ? 'BOSS' : 'EMPLOYEE'}
                </p>
              </div>
            </div>
          )}

          <nav className="mobile-menu-nav">
            {role === 'boss' ? (
              <>
                <Link href="/boss" className="mobile-nav-link" onClick={() => setIsOpen(false)}>
                  ◼ Dashboard
                </Link>
                <Link href="/boss/tasks" className="mobile-nav-link" onClick={() => setIsOpen(false)}>
                  ≡ All Tasks
                </Link>
                <Link href="/boss/team" className="mobile-nav-link" onClick={() => setIsOpen(false)}>
                  ◈ Team &amp; Invites
                </Link>
                <Link href="/boss/team/overview" className="mobile-nav-link" onClick={() => setIsOpen(false)}>
                  ↳ Team Overview
                </Link>
                <Link href="/boss/team/performance" className="mobile-nav-link" onClick={() => setIsOpen(false)}>
                  ↳ Performance
                </Link>
              </>
            ) : (
              <Link href="/deck" className="mobile-nav-link" onClick={() => setIsOpen(false)}>
                ◼ My Tasks
              </Link>
            )}
          </nav>

          <div className="mobile-menu-footer">
            <SignOutButton />
          </div>
        </div>
      )}
    </header>
  );
}

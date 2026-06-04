'use client';

import { useState } from 'react';
import Link from 'next/link';
import { signOut } from '@/app/actions/auth';

interface MobileHeaderProps {
  role: 'boss' | 'employee';
  userName?: string;
}

export function MobileHeader({ role, userName }: MobileHeaderProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <header className="md:hidden sticky top-0 z-50 w-full bg-[#002147] border-b-2 border-[#002147]">
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/15">
        <div className="flex flex-col">
          <span className="font-mono text-xs font-bold tracking-widest text-[#FFD700]">
            ▶ COMMAND
          </span>
          <span className="font-mono text-[8px] text-white/35 tracking-wider uppercase">
            {role === 'boss' ? 'Boss Mode' : 'Execution Deck'}
          </span>
        </div>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="text-[#FFD700] text-lg px-2 font-mono bg-transparent border-0 cursor-pointer"
          aria-label="Toggle Navigation"
        >
          {isOpen ? '✕' : '☰'}
        </button>
      </div>

      {isOpen && (
        <div className="bg-[#001530] border-b-2 border-[#002147] flex flex-col animate-[slide-down_150ms_ease]">
          {userName && (
            <div className="flex items-center gap-3 p-4 border-b border-white/10">
              <div className="w-6 h-6 bg-[#FFD700] text-[#002147] font-mono font-bold text-xs flex items-center justify-center">
                {userName[0].toUpperCase()}
              </div>
              <div>
                <p className="font-mono text-xs text-white font-bold">{userName}</p>
                <p className="font-mono text-[8px] text-[#FFD700] tracking-wider uppercase">
                  {role === 'boss' ? 'BOSS' : 'EMPLOYEE'}
                </p>
              </div>
            </div>
          )}

          <nav className="flex flex-col py-2">
            {role === 'boss' ? (
              <>
                <Link
                  href="/boss"
                  className="block px-5 py-3 font-mono text-[10px] font-semibold tracking-widest uppercase text-white/65 hover:text-[#FFD700] hover:bg-white/5"
                  onClick={() => setIsOpen(false)}
                >
                  ◼ Dashboard
                </Link>
                <Link
                  href="/boss/tasks"
                  className="block px-5 py-3 font-mono text-[10px] font-semibold tracking-widest uppercase text-white/65 hover:text-[#FFD700] hover:bg-white/5"
                  onClick={() => setIsOpen(false)}
                >
                  ≡ All Tasks
                </Link>
                <Link
                  href="/boss/team"
                  className="block px-5 py-3 font-mono text-[10px] font-semibold tracking-widest uppercase text-white/65 hover:text-[#FFD700] hover:bg-white/5"
                  onClick={() => setIsOpen(false)}
                >
                  ◈ Team & Invites
                </Link>
              </>
            ) : (
              <Link
                href="/deck"
                className="block px-5 py-3 font-mono text-[10px] font-semibold tracking-widest uppercase text-white/65 hover:text-[#FFD700] hover:bg-white/5"
                onClick={() => setIsOpen(false)}
              >
                ◼ My Tasks
              </Link>
            )}
          </nav>

          <div className="p-4 border-t border-white/10">
            <form action={signOut}>
              <button
                type="submit"
                className="btn btn-ghost btn-sm"
                style={{
                  width: '100%',
                  color: 'var(--white)',
                  borderColor: 'rgba(255,255,255,0.2)',
                }}
              >
                SIGN OUT
              </button>
            </form>
          </div>
        </div>
      )}
    </header>
  );
}

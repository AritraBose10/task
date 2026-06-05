'use client';

import { auth } from '@/lib/firebase/client';
import { signOut as firebaseSignOut } from 'firebase/auth';
import { signOut as serverSignOut } from '@/app/actions/auth';
import { useTransition } from 'react';

export function SignOutButton() {
  const [isPending, startTransition] = useTransition();

  async function handleSignOut(e: React.MouseEvent) {
    e.preventDefault();
    startTransition(async () => {
      try {
        // Clear client-side firebase auth session
        await firebaseSignOut(auth);
      } catch (err) {
        console.error('[SignOutButton] Client signout error:', err);
      }
      // Clear server session cookie and redirect
      await serverSignOut();
    });
  }

  return (
    <button
      onClick={handleSignOut}
      disabled={isPending}
      className="btn btn-ghost btn-sm"
      style={{
        width: '100%',
        color: 'rgba(255,255,255,0.45)',
        borderColor: 'rgba(255,255,255,0.2)',
      }}
      id="sidebar-signout-btn"
    >
      {isPending ? 'SIGNING OUT...' : 'SIGN OUT'}
    </button>
  );
}

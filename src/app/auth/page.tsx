'use client';

export const dynamic = 'force-dynamic';

import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase/client';
import { signInBoss } from '@/app/actions/auth';
import { useRouter } from 'next/navigation';

export default function AuthPage() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  async function handleGoogleSignIn() {
    setLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      const { role, error } = await signInBoss(idToken);
      if (error) {
        // Sign out of client-side firebase auth so we don't have a mismatched local session
        await auth.signOut();
        setError(error);
        setLoading(false);
        return;
      }
      router.push(role === 'boss' ? '/boss' : '/deck');
    } catch (err) {
      console.error(err);
      setError('Sign-in failed. Please try again.');
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        background: 'var(--navy)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <div style={{ width: '100%', maxWidth: 400 }}>
        {/* Logo mark */}
        <div style={{ marginBottom: 40, textAlign: 'center' }}>
          <div
            style={{
              display: 'inline-block',
              background: 'var(--gold)',
              color: 'var(--navy)',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              fontSize: 11,
              letterSpacing: 4,
              textTransform: 'uppercase',
              padding: '6px 14px',
              marginBottom: 16,
            }}
          >
            ▶ COMMAND
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 28,
              fontWeight: 700,
              color: 'var(--white)',
              lineHeight: 1.1,
              letterSpacing: -0.5,
            }}
          >
            Task Management<br />
            <span style={{ color: 'var(--gold)' }}>System</span>
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'rgba(255,255,255,0.45)',
              marginTop: 12,
              letterSpacing: 1,
            }}
          >
            BOSS ACCESS ONLY
          </p>
        </div>

        {/* Sign-in card */}
        <div
          style={{
            background: 'var(--white)',
            border: '2px solid var(--gold)',
            padding: '32px',
          }}
        >
          <p className="label" style={{ marginBottom: 20, color: 'var(--navy)' }}>
            Authenticate with Google
          </p>

          {error && (
            <div
              style={{
                background: 'var(--red-alert-bg)',
                border: '1px solid var(--red-alert)',
                padding: '10px 12px',
                marginBottom: 16,
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: 'var(--red-alert)',
              }}
            >
              {error}
            </div>
          )}

          <button
            id="google-signin-btn"
            className="btn btn-primary btn-lg"
            onClick={handleGoogleSignIn}
            disabled={loading}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {loading ? (
              'SIGNING IN...'
            ) : (
              <>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                SIGN IN WITH GOOGLE
              </>
            )}
          </button>

          <div style={{ height: 24 }} />

          <div
            style={{
              borderTop: '1px solid var(--gray-light)',
              paddingTop: 16,
            }}
          >
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                color: 'var(--gray-mid)',
                lineHeight: 1.6,
                letterSpacing: '0.5px',
              }}
            >
              Employees: use your magic invite link to join. Contact your boss if you need one.
            </p>
          </div>
        </div>

        <p
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 9,
            color: 'rgba(255,255,255,0.25)',
            textAlign: 'center',
            marginTop: 20,
            letterSpacing: 2,
            textTransform: 'uppercase',
          }}
        >
          Command Task System · Confidential
        </p>
      </div>
    </div>
  );
}

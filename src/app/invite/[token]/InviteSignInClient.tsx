'use client';

import { useState } from 'react';
import { signInWithPopup } from 'firebase/auth';
import { auth, googleProvider } from '@/lib/firebase/client';
import { completeOnboarding } from '@/app/actions/invite';
import { useRouter } from 'next/navigation';
import { Input } from '@/components/ui/Input';

interface InviteSignInClientProps {
  inviteId: string;
  rawToken: string;
}

export function InviteSignInClient({ inviteId }: InviteSignInClientProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [phone, setPhone] = useState('');
  const router = useRouter();

  async function handleSignIn() {
    setLoading(true);
    setError(null);
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const idToken = await result.user.getIdToken();
      await completeOnboarding({ inviteId, idToken, phone: phone.trim() || undefined });
      router.push('/deck');
    } catch (err) {
      console.error(err);
      setError('Sign-in failed. This link may have already been used.');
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
      <div style={{ width: '100%', maxWidth: 440 }}>
        <div style={{ textAlign: 'center', marginBottom: 36 }}>
          <div
            style={{
              display: 'inline-block',
              background: 'var(--gold)',
              color: 'var(--navy)',
              fontFamily: 'var(--font-mono)',
              fontWeight: 700,
              fontSize: 11,
              letterSpacing: 4,
              padding: '6px 14px',
              marginBottom: 16,
            }}
          >
            ▶ COMMAND
          </div>
          <h1
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 24,
              fontWeight: 700,
              color: 'var(--white)',
              lineHeight: 1.2,
            }}
          >
            You&apos;ve been invited<br />
            <span style={{ color: 'var(--gold)' }}>to the team.</span>
          </h1>
          <p
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'rgba(255,255,255,0.4)',
              marginTop: 10,
              letterSpacing: 1,
            }}
          >
            Sign in to access your Execution Deck
          </p>
        </div>

        <div
          style={{
            background: 'var(--white)',
            border: '2px solid var(--gold)',
            padding: '32px',
          }}
        >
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

          <div style={{ marginBottom: 20 }}>
            <Input
              id="phone-input"
              label="Phone Number (for SMS alerts)"
              type="tel"
              placeholder="+1 555 000 0000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 10,
                color: 'var(--gray-mid)',
                marginTop: 4,
              }}
            >
              Optional. Used for overdue task reminders.
            </p>
          </div>

          <button
            id="invite-google-signin-btn"
            className="btn btn-primary btn-lg"
            onClick={handleSignIn}
            disabled={loading}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {loading ? 'SIGNING IN...' : 'SIGN IN WITH GOOGLE & JOIN'}
          </button>
        </div>
      </div>
    </div>
  );
}

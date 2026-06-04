export const dynamic = 'force-dynamic';
import { redeemInviteToken } from '@/app/actions/invite';
import { InviteSignInClient } from './InviteSignInClient';
import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Join Team — Command',
  description: 'Accept your team invite and sign in to access the Execution Deck.',
};

export default async function InvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  let inviteId: string | null = null;
  let errorType: string | null = null;

  try {
    const result = await redeemInviteToken(token);
    inviteId = result.inviteId;
  } catch (err) {
    errorType = (err as Error).message;
  }

  if (errorType || !inviteId) {
    const messages: Record<string, string> = {
      INVALID_TOKEN: 'This invite link is invalid.',
      ALREADY_USED: 'This invite link has already been used.',
      EXPIRED: 'This invite link has expired. Ask your boss to generate a new one.',
    };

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
        <div
          style={{
            background: 'var(--white)',
            border: '3px solid var(--red-alert)',
            padding: 32,
            maxWidth: 400,
            width: '100%',
          }}
        >
          <div className="navy-tag" style={{ marginBottom: 16, background: 'var(--red-alert)' }}>
            INVITE ERROR
          </div>
          <h1 className="heading-lg" style={{ marginBottom: 12 }}>
            Link Invalid
          </h1>
          <p style={{ fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gray-mid)', lineHeight: 1.6 }}>
            {messages[errorType ?? ''] ?? 'An unknown error occurred.'}
          </p>
        </div>
      </div>
    );
  }

  return <InviteSignInClient inviteId={inviteId} rawToken={token} />;
}

'use client';

import { useState, useTransition } from 'react';
import { generateInviteLink } from '@/app/actions/invite';

interface InviteLinkGeneratorProps {
  bossUid: string;
}

export function InviteLinkGenerator({ bossUid }: InviteLinkGeneratorProps) {
  const [link, setLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleGenerate() {
    startTransition(async () => {
      const url = await generateInviteLink(bossUid);
      setLink(url);
      setCopied(false);
    });
  }

  function handleCopy() {
    if (!link) return;
    navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="card" style={{ maxWidth: 640 }}>
      <div className="card-header">
        <p className="heading-md">Generate Magic Invite Link</p>
      </div>
      <p
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          color: 'var(--gray-mid)',
          marginBottom: 16,
          lineHeight: 1.6,
        }}
      >
        Each link is single-use and expires in 24 hours. Share it with your employee — they will sign in with Google and be onboarded automatically.
      </p>

      {link && (
        <div style={{ marginBottom: 16 }}>
          <p className="label" style={{ marginBottom: 6 }}>Invite Link</p>
          <div className="invite-box">{link}</div>
          <div style={{ marginTop: 8 }}>
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleCopy}
              id="copy-invite-btn"
            >
              {copied ? '✓ COPIED' : 'COPY LINK'}
            </button>
          </div>
        </div>
      )}

      <button
        className="btn btn-primary"
        onClick={handleGenerate}
        disabled={isPending}
        id="generate-invite-btn"
      >
        {isPending ? 'GENERATING...' : link ? '↻ REGENERATE LINK' : '+ GENERATE INVITE LINK'}
      </button>
    </div>
  );
}

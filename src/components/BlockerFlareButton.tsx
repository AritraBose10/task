'use client';

import { useState, useTransition } from 'react';
import { triggerBlockerFlare } from '@/app/actions/blocker';

interface BlockerFlareButtonProps {
  taskId: string;
  actorUid: string;
  actorName: string;
  actorEmail: string;
  isActive: boolean;
}

export function BlockerFlareButton({
  taskId,
  actorUid,
  actorName,
  actorEmail,
  isActive,
}: BlockerFlareButtonProps) {
  const [note, setNote] = useState('');
  const [showInput, setShowInput] = useState(false);
  const [isPending, startTransition] = useTransition();

  if (isActive) {
    return (
      <div
        style={{
          padding: '12px 16px',
          background: 'var(--red-alert-bg)',
          border: 'var(--border-red)',
          display: 'flex',
          alignItems: 'center',
          gap: 12,
          fontFamily: 'var(--font-mono)',
          fontSize: 12,
          color: 'var(--red-alert)',
          fontWeight: 700,
          letterSpacing: '1px',
        }}
      >
        <span style={{ fontSize: 16 }}>🔴</span>
        <span>BLOCKER FLARE ACTIVE — Boss has been notified.</span>
      </div>
    );
  }

  function handleFire() {
    startTransition(async () => {
      await triggerBlockerFlare({
        taskId,
        actorUid,
        actorName,
        actorEmail,
        note: note.trim() || undefined,
      });
      setShowInput(false);
      setNote('');
    });
  }

  return (
    <div>
      {!showInput ? (
        <button
          className="btn btn-danger"
          onClick={() => setShowInput(true)}
          id="blocker-flare-btn"
        >
          🚨 TRIGGER BLOCKER FLARE
        </button>
      ) : (
        <div
          style={{
            border: 'var(--border-red)',
            background: 'var(--red-alert-bg)',
            padding: '16px',
          }}
        >
          <p
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              fontWeight: 700,
              letterSpacing: '2px',
              textTransform: 'uppercase',
              color: 'var(--red-alert)',
              marginBottom: 10,
            }}
          >
            🚨 Fire Blocker Flare
          </p>
          <p
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'var(--navy)',
              marginBottom: 10,
            }}
          >
            This will alert your boss via email and turn this task red. Describe the blocker:
          </p>
          <textarea
            className="input"
            style={{ marginBottom: 10, fontSize: 12, minHeight: 60 }}
            placeholder="Describe what is blocking you... (optional)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              className="btn btn-danger"
              onClick={handleFire}
              disabled={isPending}
              id="blocker-flare-confirm-btn"
            >
              {isPending ? 'FIRING...' : 'CONFIRM — FIRE FLARE'}
            </button>
            <button
              className="btn btn-ghost btn-sm"
              onClick={() => { setShowInput(false); setNote(''); }}
              disabled={isPending}
            >
              CANCEL
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

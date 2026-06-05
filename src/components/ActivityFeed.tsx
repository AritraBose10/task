'use client';

import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase/client';
import { onAuthStateChanged } from 'firebase/auth';
import type { ActivityEntry, ActivityType } from '@/types/activity';
import { useTransition } from 'react';
import { addActivityNote } from '@/app/actions/activity';

const TYPE_DOT_CLASS: Record<ActivityType, string> = {
  status_change: 'feed-dot-status',
  note: 'feed-dot-note',
  subtask_added: 'feed-dot-system',
  blocker_flare: 'feed-dot-blocker',
  blocker_cleared: 'feed-dot-system',
  subtask_completed: 'feed-dot-system',
  task_created: 'feed-dot-system',
  approval_submitted: 'feed-dot-status',
  task_approved: 'feed-dot-status',
  task_rejected: 'feed-dot-blocker',
};

function formatTime(ms: number): string {
  const d = new Date(ms);
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

interface ActivityFeedProps {
  taskId: string;
  currentUserUid: string;
  currentUserName: string;
  initialEntries: ActivityEntry[];
}

export function ActivityFeed({ taskId, currentUserUid, currentUserName, initialEntries }: ActivityFeedProps) {
  const [entries, setEntries] = useState<ActivityEntry[]>(initialEntries);
  const [note, setNote] = useState('');
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    setEntries(initialEntries);
  }, [initialEntries]);

  useEffect(() => {
    let unsubSnap: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubSnap) {
        unsubSnap();
        unsubSnap = null;
      }

      if (user) {
        const q = query(
          collection(db, 'tasks', taskId, 'activity'),
          orderBy('createdAt', 'desc')
        );
        unsubSnap = onSnapshot(
          q,
          (snap) => {
            setEntries(
              snap.docs.map((d) => ({ id: d.id, ...d.data() } as ActivityEntry))
            );
          },
          (error) => {
            console.warn('[ActivityFeed] Snapshot listener failed (possibly rules restriction). Falling back to Server data:', error.message);
          }
        );
      }
    });

    return () => {
      unsubAuth();
      if (unsubSnap) unsubSnap();
    };
  }, [taskId]);

  function handleNoteSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    const content = note.trim();
    setNote('');
    startTransition(async () => {
      await addActivityNote({
        taskId,
        content,
        actorUid: currentUserUid,
        actorName: currentUserName,
      });
    });
  }

  return (
    <div>
      {/* Note composer */}
      <form onSubmit={handleNoteSubmit} style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
        <input
          className="input"
          style={{ flex: 1, fontSize: 12 }}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Add a note to the activity feed..."
          disabled={isPending}
        />
        <button
          type="submit"
          className="btn btn-ghost btn-sm"
          disabled={isPending || !note.trim()}
        >
          POST
        </button>
      </form>

      {/* Feed entries */}
      {entries.length === 0 ? (
        <div className="empty-state" style={{ padding: '24px', border: '1px dashed var(--gray-light)' }}>
          <p>No activity yet.</p>
        </div>
      ) : (
        <div>
          {entries.map((entry) => (
            <div key={entry.id} className="feed-entry">
              <div className={`feed-dot ${TYPE_DOT_CLASS[entry.type]}`} />
              <div>
                <p className="feed-content">{entry.content}</p>
                <p className="feed-meta">
                  {entry.actorName} · {formatTime(entry.createdAt)}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState, useTransition } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase/client';
import { onAuthStateChanged } from 'firebase/auth';
import { completeSubtask, uncompleteSubtask, addSubtask } from '@/app/actions/subtasks';
import { ScopeBadge } from '@/components/ui/Badge';
import type { Subtask } from '@/types/task';

interface SubtaskChecklistProps {
  taskId: string;
  isEmployee: boolean;
  isLocked: boolean; // scopeLocked — shows the SCOPE+ banner if true
  currentUserUid: string;
  currentUserName: string;
  taskStatus: string;
  initialSubtasks: Subtask[];
}

export function SubtaskChecklist({
  taskId,
  isEmployee,
  isLocked,
  currentUserUid,
  currentUserName,
  taskStatus,
  initialSubtasks,
}: SubtaskChecklistProps) {
  const [subtasks, setSubtasks] = useState<Subtask[]>(initialSubtasks);
  const [proofInputs, setProofInputs] = useState<Record<string, string>>({});
  const [expandedProof, setExpandedProof] = useState<string | null>(null);
  const [newLabel, setNewLabel] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Sync state if props change from server (e.g. after action revalidation)
  useEffect(() => {
    setSubtasks(initialSubtasks);
  }, [initialSubtasks]);

  useEffect(() => {
    let unsubSnap: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubSnap) {
        unsubSnap();
        unsubSnap = null;
      }

      if (user) {
        const q = query(
          collection(db, 'tasks', taskId, 'subtasks'),
          orderBy('createdAt', 'asc')
        );
        unsubSnap = onSnapshot(
          q,
          (snap) => {
            setSubtasks(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Subtask)));
          },
          (error) => {
            // Log snapshot error but fallback to prop state instead of crashing/clearing
            console.warn('[SubtaskChecklist] Snapshot listener failed (possibly rules restriction). Falling back to Server data:', error.message);
          }
        );
      }
    });

    return () => {
      unsubAuth();
      if (unsubSnap) unsubSnap();
    };
  }, [taskId]);

  const canEdit = isEmployee && (taskStatus === 'in_progress' || taskStatus === 'blocked');
  const scopeAddedCount = subtasks.filter((s) => s.addedAfterLock).length;

  function handleToggle(subtask: Subtask) {
    if (!canEdit) return;
    if (!subtask.completed) {
      // Expand proof input before completing
      setExpandedProof(subtask.id);
    } else {
      // Optimistic update
      setSubtasks((prev) =>
        prev.map((s) => (s.id === subtask.id ? { ...s, completed: false, proofOfWork: null } : s))
      );
      startTransition(async () => {
        try {
          await uncompleteSubtask({ taskId, subtaskId: subtask.id });
        } catch (err) {
          setError((err as Error).message);
          setSubtasks(initialSubtasks);
        }
      });
    }
  }

  function handleComplete(subtaskId: string) {
    const proofUrl = proofInputs[subtaskId]?.trim() || undefined;
    setError(null);
    setExpandedProof(null);

    // Optimistic update
    setSubtasks((prev) =>
      prev.map((s) => (s.id === subtaskId ? { ...s, completed: true, proofOfWork: proofUrl || null } : s))
    );

    startTransition(async () => {
      try {
        await completeSubtask({
          taskId,
          subtaskId,
          proofUrl,
          actorUid: currentUserUid,
          actorName: currentUserName,
        });
      } catch (err) {
        setError((err as Error).message);
        setSubtasks(initialSubtasks);
      }
    });
  }

  function handleAddSubtask(e: React.FormEvent) {
    e.preventDefault();
    if (!newLabel.trim()) return;
    const label = newLabel.trim();
    setNewLabel('');

    // Optimistic update with temp ID
    const tempId = `temp-${Date.now()}`;
    const newSub: Subtask = {
      id: tempId,
      label,
      completed: false,
      proofOfWork: null,
      addedAfterLock: isLocked,
      completedAt: null,
      createdAt: Date.now(),
    };
    setSubtasks((prev) => [...prev, newSub]);

    startTransition(async () => {
      try {
        await addSubtask({ taskId, label, actorUid: currentUserUid, actorName: currentUserName });
      } catch (err) {
        setError((err as Error).message);
        setSubtasks(initialSubtasks);
      }
    });
  }

  const required = subtasks.filter((s) => !s.addedAfterLock);
  const requiredDone = required.filter((s) => s.completed).length;
  const progress = required.length > 0 ? Math.round((requiredDone / required.length) * 100) : 0;

  return (
    <div>
      {/* Scope lock banner */}
      {isLocked && scopeAddedCount > 0 && (
        <div
          style={{
            background: 'rgba(255,215,0,0.1)',
            border: 'var(--border-gold)',
            padding: '8px 14px',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontFamily: 'var(--font-mono)',
            fontSize: 10,
            color: 'var(--gold-dim)',
            letterSpacing: '1px',
          }}
        >
          <span>⚠</span>
          <span>SCOPE CHANGE — {scopeAddedCount} subtask{scopeAddedCount > 1 ? 's' : ''} added mid-execution</span>
        </div>
      )}

      {/* Progress bar */}
      <div style={{ marginBottom: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
          <span className="label">Subtask Progress</span>
          <span
            style={{
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'var(--navy)',
              fontWeight: 700,
            }}
          >
            {requiredDone}/{required.length} required
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {error && (
        <p
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            color: 'var(--red-alert)',
            marginBottom: 8,
          }}
        >
          {error}
        </p>
      )}

      {/* Subtask rows */}
      {subtasks.map((subtask) => (
        <div key={subtask.id}>
          <div className={`subtask-row ${subtask.completed ? 'completed' : ''}`}>
            <input
              type="checkbox"
              className="subtask-checkbox"
              checked={subtask.completed}
              onChange={() => handleToggle(subtask)}
              disabled={!canEdit || isPending}
              id={`subtask-${subtask.id}`}
            />
            <div>
              <label
                htmlFor={`subtask-${subtask.id}`}
                className={`subtask-label ${subtask.completed ? 'done' : ''}`}
                style={{ cursor: canEdit ? 'pointer' : 'default' }}
              >
                {subtask.label}
              </label>
              {subtask.proofOfWork && (
                <a
                  href={subtask.proofOfWork}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{
                    display: 'block',
                    fontFamily: 'var(--font-mono)',
                    fontSize: 10,
                    color: 'var(--navy-mid)',
                    marginTop: 2,
                    textDecoration: 'underline',
                  }}
                >
                  🔗 {subtask.proofOfWork.slice(0, 60)}{subtask.proofOfWork.length > 60 ? '…' : ''}
                </a>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              {subtask.addedAfterLock && <ScopeBadge />}
            </div>
          </div>

          {/* Proof of Work input — shown when checking off */}
          {expandedProof === subtask.id && (
            <div
              style={{
                padding: '10px 12px 12px 44px',
                background: 'rgba(0,33,71,0.03)',
                borderBottom: '1px solid var(--gray-light)',
              }}
            >
              <p className="label" style={{ marginBottom: 6 }}>
                Proof of Work URL (optional)
              </p>
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  className="input"
                  style={{ flex: 1, fontSize: 11 }}
                  placeholder="https://..."
                  value={proofInputs[subtask.id] ?? ''}
                  onChange={(e) =>
                    setProofInputs((p) => ({ ...p, [subtask.id]: e.target.value }))
                  }
                />
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => handleComplete(subtask.id)}
                  disabled={isPending}
                >
                  CONFIRM
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={() => setExpandedProof(null)}
                >
                  CANCEL
                </button>
              </div>
            </div>
          )}
        </div>
      ))}

      {/* Add subtask (employee, any status except in_review/approved/rejected) */}
      {isEmployee && !['in_review', 'approved', 'rejected'].includes(taskStatus) && (
        <form
          onSubmit={handleAddSubtask}
          style={{
            display: 'flex',
            gap: 8,
            padding: '12px',
            borderTop: '1px dashed var(--gray-light)',
            marginTop: 4,
          }}
        >
          <input
            className="input"
            style={{ flex: 1, fontSize: 12 }}
            placeholder="Add subtask..."
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            disabled={isPending}
          />
          <button
            type="submit"
            className="btn btn-ghost btn-sm"
            disabled={isPending || !newLabel.trim()}
          >
            + ADD
          </button>
        </form>
      )}
    </div>
  );
}

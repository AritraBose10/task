'use client';

import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '@/lib/firebase/client';
import { onAuthStateChanged } from 'firebase/auth';
import { StatusBadge, PriorityBadge, BlockerBadge } from '@/components/ui/Badge';
import { DeckCreateTaskDrawer } from './DeckCreateTaskDrawer';
import Link from 'next/link';
import type { Task, TaskStatus } from '@/types/task';

interface DeckKanbanProps {
  tasks: Task[];
  employeeUid: string;
  employeeName: string;
}

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'todo', label: 'To Do' },
  { status: 'in_progress', label: 'In Progress' },
  { status: 'blocked', label: 'Blocked' },
  { status: 'in_review', label: 'In Review' },
];

export function DeckKanban({ tasks: initial, employeeUid, employeeName }: DeckKanbanProps) {
  const [tasks, setTasks] = useState<Task[]>(initial);
  const [showDrawer, setShowDrawer] = useState(false);

  // Real-time updates from Firestore
  useEffect(() => {
    if (!employeeUid) return;

    let unsubSnap: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      // Clean up previous snapshot listener if auth changed
      if (unsubSnap) {
        unsubSnap();
        unsubSnap = null;
      }

      if (user) {
        const q = query(
          collection(db, 'tasks'),
          where('assignedTo', '==', employeeUid),
          orderBy('createdAt', 'desc')
        );
        unsubSnap = onSnapshot(
          q,
          (snap) => {
            setTasks(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Task)));
          },
          (error) => {
            console.error('[DeckKanban] Snapshot error:', error);
          }
        );
      }
    });

    return () => {
      unsubAuth();
      if (unsubSnap) unsubSnap();
    };
  }, [employeeUid]);

  return (
    <>
      {/* Header bar with create button */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          marginBottom: 20,
        }}
      >
        <button
          className="btn btn-gold"
          onClick={() => setShowDrawer(true)}
          id="deck-new-task-btn"
        >
          + NEW TASK
        </button>
      </div>

      {/* Kanban columns */}
      <div className="kanban-grid">
        {COLUMNS.map((col) => {
          const colTasks = tasks.filter((t) => t.status === col.status);
          return (
            <div key={col.status} className="kanban-col">
              <div className="kanban-col-header">
                <span>{col.label.toUpperCase()}</span>
                <span className="kanban-count">{colTasks.length}</span>
              </div>
              {colTasks.length === 0 ? (
                <div style={{ padding: '24px 14px' }}>
                  <p
                    style={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: 10,
                      color: 'var(--gray-mid)',
                      textAlign: 'center',
                      letterSpacing: 1,
                    }}
                  >
                    EMPTY
                  </p>
                </div>
              ) : (
                colTasks.map((task) => (
                  <Link
                    key={task.id}
                    href={`/deck/tasks/${task.id}`}
                    className={`task-card ${task.blockerFlareActive ? 'blocked-card' : ''}`}
                  >
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        marginBottom: 6,
                        flexWrap: 'wrap',
                      }}
                    >
                      <PriorityBadge priority={task.priority} />
                      {task.blockerFlareActive && <BlockerBadge />}
                    </div>
                    <p
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--navy)',
                        marginBottom: 8,
                        lineHeight: 1.3,
                      }}
                    >
                      {task.title}
                    </p>
                    {task.dueDate && (
                      <p
                        style={{
                          fontFamily: 'var(--font-mono)',
                          fontSize: 10,
                          color:
                            task.dueDate < Date.now()
                              ? 'var(--red-alert)'
                              : 'var(--gray-mid)',
                          letterSpacing: '0.5px',
                        }}
                      >
                        DUE {new Date(task.dueDate).toLocaleDateString()}
                      </p>
                    )}
                  </Link>
                ))
              )}
            </div>
          );
        })}
      </div>

      {showDrawer && (
        <DeckCreateTaskDrawer
          employeeUid={employeeUid}
          employeeName={employeeName}
          onClose={() => setShowDrawer(false)}
        />
      )}
    </>
  );
}

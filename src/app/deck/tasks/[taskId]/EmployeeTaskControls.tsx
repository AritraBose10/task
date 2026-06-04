'use client';

import { useTransition } from 'react';
import { updateTaskStatus, submitForReview } from '@/app/actions/tasks';
import type { TaskStatus } from '@/types/task';

interface EmployeeTaskControlsProps {
  taskId: string;
  currentStatus: TaskStatus;
  employeeUid: string;
  employeeName: string;
  canSubmit: boolean;
}

export function EmployeeTaskControls({
  taskId,
  currentStatus,
  employeeUid,
  employeeName,
  canSubmit,
}: EmployeeTaskControlsProps) {
  const [isPending, startTransition] = useTransition();

  function transition(to: TaskStatus) {
    startTransition(async () => {
      await updateTaskStatus({
        taskId,
        newStatus: to,
        actorUid: employeeUid,
        actorName: employeeName,
      });
    });
  }

  function handleSubmitReview() {
    startTransition(async () => {
      await submitForReview({ taskId, employeeUid, employeeName });
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {currentStatus === 'todo' && (
        <button
          className="btn btn-primary"
          onClick={() => transition('in_progress')}
          disabled={isPending}
          id="start-task-btn"
        >
          ▶ START TASK
        </button>
      )}

      {currentStatus === 'in_progress' && (
        <>
          <button
            className="btn btn-gold"
            onClick={handleSubmitReview}
            disabled={isPending || !canSubmit}
            id="submit-review-btn"
            title={!canSubmit ? 'Complete all required subtasks first' : ''}
          >
            ★ SUBMIT FOR REVIEW
          </button>
          {!canSubmit && (
            <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--gray-mid)', letterSpacing: '0.5px' }}>
              Complete all required subtasks to unlock review submission.
            </p>
          )}
        </>
      )}

      {currentStatus === 'blocked' && (
        <button
          className="btn btn-ghost"
          onClick={() => transition('in_progress')}
          disabled={isPending}
          id="resume-task-btn"
        >
          ↺ RESUME WORK
        </button>
      )}

      {currentStatus === 'rejected' && (
        <button
          className="btn btn-ghost"
          onClick={() => transition('in_progress')}
          disabled={isPending}
          id="restart-task-btn"
        >
          ↺ CONTINUE WORKING
        </button>
      )}

      {currentStatus === 'in_review' && (
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            color: 'var(--gold-dim)',
            padding: '10px 12px',
            background: 'rgba(255,215,0,0.06)',
            border: '1px solid var(--gold)',
          }}
        >
          Waiting for boss approval — no actions available.
        </div>
      )}

      {currentStatus === 'approved' && (
        <div
          style={{
            fontFamily: 'var(--font-mono)',
            fontSize: 11,
            color: 'var(--green-ok)',
            padding: '10px 12px',
            background: 'rgba(52,199,89,0.06)',
            border: '1px solid var(--green-ok)',
          }}
        >
          ✓ Task complete and approved.
        </div>
      )}
    </div>
  );
}

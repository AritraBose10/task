'use client';

import { useTransition } from 'react';
import { removeEmployee } from '@/app/actions/invite';

interface Props {
  employeeUid: string;
  employeeName: string;
}

export function RemoveEmployeeButton({ employeeUid, employeeName }: Props) {
  const [isPending, startTransition] = useTransition();

  function handleRemove() {
    const ok = confirm(
      `Are you sure you want to remove ${employeeName}? They will be completely deleted from the system and all their assigned tasks will be set to unassigned.`
    );
    if (!ok) return;

    startTransition(async () => {
      try {
        await removeEmployee(employeeUid);
      } catch (err) {
        console.error(err);
        alert('Failed to remove employee.');
      }
    });
  }

  return (
    <button
      onClick={handleRemove}
      disabled={isPending}
      className="btn btn-danger"
      id="remove-employee-btn"
      style={{
        background: 'var(--red-alert)',
        color: 'var(--white)',
        border: 'none',
        padding: '8px 16px',
        fontFamily: 'var(--font-mono)',
        fontSize: 12,
        fontWeight: 700,
        cursor: 'pointer',
      }}
    >
      {isPending ? 'REMOVING...' : '✕ REMOVE EMPLOYEE'}
    </button>
  );
}

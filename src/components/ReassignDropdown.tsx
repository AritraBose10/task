'use client';

import { useState, useTransition } from 'react';
import { reassignTask } from '@/app/actions/tasks';
import type { AppUser } from '@/types/user';

interface ReassignDropdownProps {
  taskId: string;
  employees: AppUser[];
  currentAssigneeId: string;
  bossUid: string;
  bossName: string;
}

export function ReassignDropdown({
  taskId,
  employees,
  currentAssigneeId,
  bossUid,
  bossName,
}: ReassignDropdownProps) {
  const [selectedUid, setSelectedUid] = useState(currentAssigneeId);
  const [isPending, startTransition] = useTransition();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const val = e.target.value;
    setSelectedUid(val);
    
    if (val === currentAssigneeId) return;

    const emp = employees.find((x) => x.uid === val);
    if (!emp) return;

    startTransition(async () => {
      try {
        await reassignTask({
          taskId,
          newAssigneeUid: val,
          newAssigneeName: emp.displayName || emp.email,
          bossUid,
          bossName,
        });
      } catch (err) {
        console.error('[ReassignDropdown] Failed to reassign:', err);
      }
    });
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      <select
        value={selectedUid}
        onChange={handleChange}
        disabled={isPending}
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 11,
          fontWeight: 700,
          border: 'var(--border)',
          background: 'var(--white)',
          padding: '6px 8px',
          outline: 'none',
          cursor: 'pointer',
          width: '100%',
        }}
        id="reassign-select"
      >
        {employees.map((emp) => (
          <option key={emp.uid} value={emp.uid}>
            {emp.displayName || emp.email}
          </option>
        ))}
      </select>
      {isPending && (
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 9, color: 'var(--gold-dim)', fontWeight: 700, marginTop: 2 }}>
          REASSIGNING...
        </span>
      )}
    </div>
  );
}

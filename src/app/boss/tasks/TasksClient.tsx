'use client';

import { useState } from 'react';
import { StatusBadge, PriorityBadge, BlockerBadge } from '@/components/ui/Badge';
import { CreateTaskDrawer } from './CreateTaskDrawer';
import Link from 'next/link';
import type { Task } from '@/types/task';
import type { AppUser } from '@/types/user';

interface TasksClientProps {
  tasks: Task[];
  employees: AppUser[];
  bossUid: string;
  bossName: string;
}

export function TasksClient({ tasks, employees, bossUid, bossName }: TasksClientProps) {
  const [showDrawer, setShowDrawer] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filtered = statusFilter === 'all' ? tasks : tasks.filter((t) => t.status === statusFilter);
  const employeeMap = Object.fromEntries(employees.map((e) => [e.uid, e.displayName || e.email]));

  return (
    <>
      <div className="page-header" style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between' }}>
        <div>
          <p className="label" style={{ marginBottom: 4 }}>BOSS · COMMAND CENTER</p>
          <h1 className="heading-xl">All Tasks</h1>
        </div>
        <button
          className="btn btn-gold"
          onClick={() => setShowDrawer(true)}
          id="new-task-btn"
        >
          + NEW TASK
        </button>
      </div>

      {/* Filter bar */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 20, flexWrap: 'wrap' }}>
        {['all', 'todo', 'in_progress', 'blocked', 'in_review', 'approved', 'rejected'].map((s) => (
          <button
            key={s}
            className={`btn btn-sm ${statusFilter === s ? 'btn-primary' : 'btn-ghost'}`}
            onClick={() => setStatusFilter(s)}
            id={`filter-${s}`}
          >
            {s === 'all' ? 'ALL' : s.replace('_', ' ').toUpperCase()}
          </button>
        ))}
      </div>

      {/* Table */}
      <div style={{ border: 'var(--border)', background: 'var(--white)' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Title</th>
              <th>Assigned To</th>
              <th>Status</th>
              <th>Priority</th>
              <th>Due</th>
              <th>Flags</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 32, fontFamily: 'var(--font-mono)', fontSize: 12, color: 'var(--gray-mid)' }}>
                  No tasks found.
                </td>
              </tr>
            ) : (
              filtered.map((task) => (
                <tr key={task.id}>
                  <td>
                    <Link
                      href={`/boss/tasks/${task.id}`}
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 13,
                        fontWeight: 700,
                        color: 'var(--navy)',
                        textDecoration: 'none',
                      }}
                    >
                      {task.title}
                    </Link>
                  </td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11 }}>
                    {employeeMap[task.assignedTo] ?? task.assignedTo.slice(0, 8) + '...'}
                  </td>
                  <td><StatusBadge status={task.status} /></td>
                  <td><PriorityBadge priority={task.priority} /></td>
                  <td style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: task.dueDate && task.dueDate < Date.now() ? 'var(--red-alert)' : 'var(--navy)' }}>
                    {task.dueDate ? new Date(task.dueDate).toLocaleDateString() : '—'}
                  </td>
                  <td>
                    {task.blockerFlareActive && <BlockerBadge />}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showDrawer && (
        <CreateTaskDrawer
          bossUid={bossUid}
          bossName={bossName}
          employees={employees}
          onClose={() => setShowDrawer(false)}
        />
      )}
    </>
  );
}

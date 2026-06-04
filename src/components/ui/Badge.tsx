import type { TaskStatus, TaskPriority } from '@/types/task';

interface StatusBadgeProps {
  status: TaskStatus;
}

interface PriorityBadgeProps {
  priority: TaskPriority;
}

const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'TO DO',
  in_progress: 'IN PROGRESS',
  blocked: 'BLOCKED',
  in_review: 'IN REVIEW',
  approved: 'APPROVED',
  rejected: 'REJECTED',
};

const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'LOW',
  medium: 'MED',
  high: 'HIGH',
  critical: 'CRIT',
};

export function StatusBadge({ status }: StatusBadgeProps) {
  return (
    <span className={`badge badge-${status}`}>
      {STATUS_LABELS[status]}
    </span>
  );
}

export function PriorityBadge({ priority }: PriorityBadgeProps) {
  return (
    <span className={`badge badge-${priority}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  );
}

export function BlockerBadge() {
  return (
    <span className="badge badge-blocked" style={{ borderColor: 'var(--red-alert)', background: 'var(--red-alert-bg)' }}>
      🔴 BLOCKED
    </span>
  );
}

export function ScopeBadge() {
  return (
    <span className="scope-badge">⚠ SCOPE+</span>
  );
}

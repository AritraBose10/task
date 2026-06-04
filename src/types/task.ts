export type TaskStatus =
  | 'todo'
  | 'in_progress'
  | 'blocked'
  | 'in_review'
  | 'approved'
  | 'rejected';

export type TaskPriority = 'low' | 'medium' | 'high' | 'critical';

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedTo: string;       // employee uid
  assignedBy: string;       // boss uid
  status: TaskStatus;
  priority: TaskPriority;
  dueDate: number | null;   // Unix timestamp ms
  blockerFlareActive: boolean;
  scopeLocked: boolean;
  reminderSentAt?: number | null;
  createdAt: number;
  updatedAt: number;
}

export interface Subtask {
  id: string;
  label: string;
  completed: boolean;
  proofOfWork: string | null; // URL
  addedAfterLock: boolean;
  completedAt: number | null;
  createdAt: number;
}

export const STATUS_LABELS: Record<TaskStatus, string> = {
  todo: 'TO DO',
  in_progress: 'IN PROGRESS',
  blocked: 'BLOCKED',
  in_review: 'IN REVIEW',
  approved: 'APPROVED',
  rejected: 'REJECTED',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'LOW',
  medium: 'MEDIUM',
  high: 'HIGH',
  critical: 'CRITICAL',
};

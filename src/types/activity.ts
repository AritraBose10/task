export type ActivityType =
  | 'status_change'
  | 'note'
  | 'subtask_added'
  | 'blocker_flare'
  | 'blocker_cleared'
  | 'subtask_completed'
  | 'task_created'
  | 'approval_submitted'
  | 'task_approved'
  | 'task_rejected';

export interface ActivityEntry {
  id: string;
  type: ActivityType;
  actorUid: string;
  actorName: string;
  content: string;
  metadata: Record<string, unknown>;
  createdAt: number; // Unix timestamp ms
}

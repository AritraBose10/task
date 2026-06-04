'use client';

import { useState, useTransition } from 'react';
import { createTask } from '@/app/actions/tasks';
import { Input, Textarea, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { TaskPriority } from '@/types/task';

interface DeckCreateTaskDrawerProps {
  employeeUid: string;
  employeeName: string;
  onClose: () => void;
}

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
  { value: 'critical', label: 'Critical' },
];

export function DeckCreateTaskDrawer({
  employeeUid,
  employeeName,
  onClose,
}: DeckCreateTaskDrawerProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueDate, setDueDate] = useState('');
  const [generateAI, setGenerateAI] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      setError('Title and description are required.');
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        await createTask({
          title: title.trim(),
          description: description.trim(),
          assignedTo: employeeUid,       // self-assigned
          assignedByUid: employeeUid,    // created by self
          assignedByName: employeeName,
          priority,
          dueDate: dueDate ? new Date(dueDate).getTime() : null,
          generateAI,
        });
        setSuccess(true);
        setTimeout(onClose, 800);
      } catch (err) {
        setError((err as Error).message);
      }
    });
  }

  return (
    <>
      <div className="drawer-overlay" onClick={onClose} />
      <div className="drawer">
        <div className="drawer-header">
          <div>
            <p
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 9,
                letterSpacing: 2,
                color: 'rgba(255,255,255,0.5)',
                textTransform: 'uppercase',
                marginBottom: 4,
              }}
            >
              NEW TASK
            </p>
            <h2
              style={{
                fontFamily: 'var(--font-mono)',
                fontSize: 18,
                fontWeight: 700,
                color: 'var(--white)',
              }}
            >
              Create Task
            </h2>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              color: 'rgba(255,255,255,0.5)',
              fontSize: 20,
              cursor: 'pointer',
              fontFamily: 'var(--font-mono)',
            }}
          >
            ✕
          </button>
        </div>

        <div className="drawer-body">
          {/* Assignee notice */}
          <div
            style={{
              background: 'rgba(0,33,71,0.04)',
              border: '1px solid var(--gray-light)',
              padding: '10px 12px',
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              color: 'var(--gray-mid)',
              lineHeight: 1.6,
            }}
          >
            ◈ This task will be assigned to <strong style={{ color: 'var(--navy)' }}>you</strong> and
            will be visible to your boss on the Command Center.
          </div>

          {success && (
            <div
              style={{
                background: 'rgba(52,199,89,0.1)',
                border: '2px solid var(--green-ok)',
                padding: '12px 16px',
                fontFamily: 'var(--font-mono)',
                fontSize: 12,
                color: 'var(--green-ok)',
                fontWeight: 700,
              }}
            >
              ✓ Task created{generateAI ? ' — AI subtasks generated.' : '.'}
            </div>
          )}

          {error && (
            <div
              style={{
                background: 'var(--red-alert-bg)',
                border: '1px solid var(--red-alert)',
                padding: '10px 12px',
                fontFamily: 'var(--font-mono)',
                fontSize: 11,
                color: 'var(--red-alert)',
              }}
            >
              {error}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            style={{ display: 'flex', flexDirection: 'column', gap: 16 }}
          >
            <Input
              id="deck-task-title"
              label="Task Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="What needs to be done?"
              required
            />

            <Textarea
              id="deck-task-description"
              label="Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the task in detail..."
              required
              style={{ minHeight: 100 }}
            />

            <Select
              id="deck-task-priority"
              label="Priority"
              options={PRIORITY_OPTIONS}
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
            />

            <Input
              id="deck-task-due-date"
              label="Due Date (optional)"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
            />

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
              <input
                id="deck-task-generate-ai"
                type="checkbox"
                checked={generateAI}
                onChange={(e) => setGenerateAI(e.target.checked)}
                className="subtask-checkbox"
                style={{ width: 16, height: 16, marginTop: 0 }}
              />
              <label
                htmlFor="deck-task-generate-ai"
                style={{ fontFamily: 'var(--font-mono)', fontSize: 11, cursor: 'pointer', fontWeight: 600 }}
              >
                GENERATE AI SUBTASKS (5 STEPS)
              </label>
            </div>

            {generateAI && (
              <div
                style={{
                  background: 'rgba(0,33,71,0.04)',
                  border: '1px solid var(--gray-light)',
                  padding: '10px 12px',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 10,
                  color: 'var(--gray-mid)',
                  lineHeight: 1.6,
                  letterSpacing: '0.5px',
                }}
              >
                ✦ Groq AI will automatically generate 5 subtask steps from your description.
              </div>
            )}

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={isPending}
              disabled={!title.trim() || !description.trim()}
              id="deck-create-task-submit"
            >
              {generateAI ? 'CREATE TASK + GENERATE SUBTASKS' : 'CREATE TASK'}
            </Button>
          </form>
        </div>
      </div>
    </>
  );
}

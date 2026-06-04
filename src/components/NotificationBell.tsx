'use client';

import { useTransition } from 'react';
import { clearNotifications } from '@/app/actions/notifications';

interface NotificationBellProps {
  uid: string;
  count: number;
}

export function NotificationBell({ uid, count }: NotificationBellProps) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (count > 0) {
      startTransition(async () => {
        try {
          await clearNotifications(uid);
        } catch (err) {
          console.error('[NotificationBell] Failed to clear:', err);
        }
      });
    }
  }

  return (
    <button
      onClick={handleClick}
      style={{
        background: 'none',
        border: 'none',
        position: 'relative',
        cursor: count > 0 ? 'pointer' : 'default',
        padding: 4,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: isPending ? 0.6 : 1,
      }}
      title={count > 0 ? `${count} unread notifications` : 'No new notifications'}
      id="notification-bell"
    >
      <span style={{ fontSize: 20 }}>🔔</span>
      {count > 0 && (
        <span
          style={{
            position: 'absolute',
            top: -2,
            right: -2,
            background: 'var(--red-alert)',
            color: 'var(--white)',
            fontFamily: 'var(--font-mono)',
            fontSize: 9,
            fontWeight: 700,
            borderRadius: '50%',
            width: 16,
            height: 16,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            lineHeight: 1,
            boxShadow: '0 0 0 2px var(--navy)',
          }}
        >
          {count}
        </span>
      )}
    </button>
  );
}

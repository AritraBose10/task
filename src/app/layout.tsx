import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Command — Task Management System',
  description:
    'Real-time brutalist task management for fast-moving teams. Boss-to-employee task assignment with AI subtask generation, Blocker Flare, and Approval Loop.',
  keywords: ['task management', 'project management', 'team productivity'],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body style={{ minHeight: '100vh' }}>{children}</body>
    </html>
  );
}

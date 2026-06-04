import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
  blocker?: boolean;
}

export function Card({ children, className = '', style, blocker = false }: CardProps) {
  return (
    <div
      className={`card ${blocker ? 'blocker-active' : ''} ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  action,
}: {
  children: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="card-header">
      <div>{children}</div>
      {action && <div>{action}</div>}
    </div>
  );
}

export function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string | number;
  accent?: 'gold' | 'red' | 'green';
}) {
  const colorMap = {
    gold: 'var(--gold-dim)',
    red: 'var(--red-alert)',
    green: 'var(--green-ok)',
  };

  return (
    <div className="stat-card">
      <p className="label">{label}</p>
      <p
        className="stat-number"
        style={{ color: accent ? colorMap[accent] : 'var(--navy)', marginTop: 6 }}
      >
        {value}
      </p>
    </div>
  );
}

import React from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
}

interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  options: { value: string; label: string }[];
}

export function Input({ label, error, id, className = '', ...props }: InputProps) {
  return (
    <div className="form-group">
      {label && (
        <label htmlFor={id} className="input-label">
          {label}
        </label>
      )}
      <input
        id={id}
        className={`input ${error ? 'border-[var(--red-alert)]' : ''} ${className}`}
        {...props}
      />
      {error && (
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--red-alert)', marginTop: 4 }}>
          {error}
        </p>
      )}
    </div>
  );
}

export function Textarea({ label, error, id, className = '', ...props }: TextareaProps) {
  return (
    <div className="form-group">
      {label && (
        <label htmlFor={id} className="input-label">
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={`input ${error ? 'border-[var(--red-alert)]' : ''} ${className}`}
        style={{ resize: 'vertical', minHeight: 80 }}
        {...props}
      />
      {error && (
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--red-alert)', marginTop: 4 }}>
          {error}
        </p>
      )}
    </div>
  );
}

export function Select({ label, error, id, options, className = '', ...props }: SelectProps) {
  return (
    <div className="form-group">
      {label && (
        <label htmlFor={id} className="input-label">
          {label}
        </label>
      )}
      <select
        id={id}
        className={`input ${error ? 'border-[var(--red-alert)]' : ''} ${className}`}
        {...props}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && (
        <p style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--red-alert)', marginTop: 4 }}>
          {error}
        </p>
      )}
    </div>
  );
}

import React, { forwardRef } from 'react';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  icon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, icon, className = '', ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1">
        {label && (
          <label className="text-sm font-medium text-text-secondary">{label}</label>
        )}
        <div className="relative">
          {icon && (
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-text-secondary">
              {icon}
            </span>
          )}
          <input
            ref={ref}
            className={`
              w-full rounded bg-surface-elevated border border-border px-3 py-2
              text-text-primary placeholder-text-secondary/60
              focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/30
              disabled:opacity-50 disabled:cursor-not-allowed
              ${icon ? 'pl-10' : ''}
              ${error ? 'border-error focus:border-error focus:ring-error/30' : ''}
              ${className}
            `}
            {...props}
          />
        </div>
        {error && <span className="text-sm text-error">{error}</span>}
      </div>
    );
  },
);

Input.displayName = 'Input';

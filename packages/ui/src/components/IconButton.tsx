import React from 'react';
import clsx from 'clsx';

interface IconButtonProps {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'ghost' | 'filled';
  disabled?: boolean;
  className?: string;
}

export function IconButton({
  icon,
  label,
  onClick,
  size = 'md',
  variant = 'ghost',
  disabled,
  className,
}: IconButtonProps) {
  const sizeClasses = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-11 h-11',
  };

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={clsx(
        'inline-flex items-center justify-center rounded-full transition-colors',
        sizeClasses[size],
        {
          'hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)]': variant === 'ghost',
          'bg-[var(--v-surface)] hover:bg-[var(--v-surface-high)] text-[var(--v-text-primary)]':
            variant === 'filled',
          'opacity-50 cursor-not-allowed': disabled,
        },
        className,
      )}
    >
      {icon}
    </button>
  );
}

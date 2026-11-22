import React from 'react';
import clsx from 'clsx';

interface ChipProps {
  label: string;
  selected?: boolean;
  removable?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  icon?: React.ReactNode;
  variant?: 'default' | 'outlined' | 'accent';
  className?: string;
}

export function Chip({
  label,
  selected,
  removable,
  onClick,
  onRemove,
  icon,
  variant = 'default',
  className,
}: ChipProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={clsx(
        'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm transition-colors',
        {
          'bg-[#1E1F20] text-[#C4C7C5] hover:bg-[#282A2C] hover:text-[#E3E3E3] border border-[#282A2C]':
            variant === 'default' && !selected,
          'border border-[#282A2C] text-[#C4C7C5] hover:bg-[#1E1F20] hover:text-[#E3E3E3]':
            variant === 'outlined' && !selected,
          'bg-[#282A2C] text-[#E3E3E3] border border-[#3C4043]': selected,
        },
        className,
      )}
    >
      {icon}
      {label}
      {removable && onRemove && (
        <span
          role="button"
          tabIndex={0}
          onClick={(e) => {
            e.stopPropagation();
            onRemove();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.stopPropagation();
              onRemove();
            }
          }}
          className="ml-0.5 hover:text-white cursor-pointer"
          aria-label={`Remove ${label}`}
        >
          ×
        </span>
      )}
    </button>
  );
}

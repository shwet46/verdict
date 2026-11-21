import React from 'react';
import { MdCheckCircle, MdWarning, MdCancel } from 'react-icons/md';

type VerdictType = 'Buy' | 'Maybe' | 'Skip';

interface VerdictBadgeProps {
  verdict: VerdictType;
  className?: string;
}

const VERDICT_CONFIG = {
  Buy: { icon: MdCheckCircle, color: 'var(--v-green)', label: 'Buy' },
  Maybe: { icon: MdWarning, color: 'var(--v-yellow)', label: 'Maybe' },
  Skip: { icon: MdCancel, color: 'var(--v-red)', label: 'Skip' },
} as const;

export function VerdictBadge({ verdict, className }: VerdictBadgeProps) {
  const config = VERDICT_CONFIG[verdict];
  const Icon = config.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-semibold ${className || ''}`}
      style={{ color: config.color, backgroundColor: `${config.color}1A` }}
    >
      <Icon size={18} />
      {config.label}
    </span>
  );
}

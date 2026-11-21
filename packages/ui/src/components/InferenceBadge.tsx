import React from 'react';
import { MdMemory, MdCloudQueue } from 'react-icons/md';

type InferenceSourceType = 'ON_DEVICE' | 'IN_CLOUD';

interface InferenceBadgeProps {
  source: InferenceSourceType;
  className?: string;
}

export function InferenceBadge({ source, className }: InferenceBadgeProps) {
  const isOnDevice = source === 'ON_DEVICE';
  const Icon = isOnDevice ? MdMemory : MdCloudQueue;
  const label = isOnDevice ? 'On-device' : 'Cloud';

  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${className || ''}`}
      style={{
        backgroundColor: 'var(--v-surface-high)',
        color: 'var(--v-text-secondary)',
      }}
    >
      <Icon size={14} />
      {label}
    </span>
  );
}

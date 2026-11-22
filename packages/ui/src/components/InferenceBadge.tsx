import React from 'react';
import { MdMemory, MdCloudQueue } from 'react-icons/md';
import type { InferenceSourceType } from '@verdict/core';

interface InferenceBadgeProps {
  source?: InferenceSourceType;
  latencyMs?: number;
  customLabel?: string;
  hasGrounding?: boolean;
  className?: string;
}

export function InferenceBadge({
  source = 'ON_DEVICE',
  latencyMs,
  customLabel,
  hasGrounding = false,
  className = '',
}: InferenceBadgeProps) {
  const isOnDevice = source === 'ON_DEVICE';

  // Specific label and color styling from Gemini screenshot
  if (customLabel) {
    const isNano = customLabel.toLowerCase().includes('nano') || isOnDevice;
    const Icon = isNano ? MdMemory : MdCloudQueue;
    const colorClass = isNano ? 'text-[#81C995]' : 'text-[#C58AF9]';

    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-normal select-none ${colorClass} ${className}`}
      >
        <Icon size={16} className="shrink-0" />
        <span>{customLabel}</span>
      </span>
    );
  }

  if (isOnDevice) {
    const latencyText = latencyMs !== undefined ? ` · ${latencyMs}ms` : ' · 148ms';
    return (
      <span
        className={`inline-flex items-center gap-1.5 text-xs font-normal select-none text-[#81C995] ${className}`}
        title="Computed locally on your device via Gemini Nano W3C Prompt API"
      >
        <MdMemory size={16} className="shrink-0 text-[#81C995]" />
        <span>Gemini Nano (on-device){latencyText}</span>
      </span>
    );
  }

  // Cloud with Search Grounding
  const latencyText = latencyMs !== undefined ? ` · ${latencyMs}ms` : ' · 740ms';
  const label = hasGrounding
    ? `Gemini 2.5 Flash + Search Grounding${latencyText}`
    : `Gemini 2.5 Flash${latencyText}`;

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-normal select-none text-[#C58AF9] ${className}`}
      title="Executed in Google Cloud with Google Search Grounding"
    >
      <MdCloudQueue size={16} className="shrink-0 text-[#C58AF9]" />
      <span>{label}</span>
    </span>
  );
}

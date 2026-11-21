import React from 'react';
import { MdCheckCircle, MdRadioButtonUnchecked } from 'react-icons/md';

export const VERDICT_STEPS = [
  'Understanding your request & locking requirements',
  'Searching verified sellers & product listings',
  'Checking listing claims against independent evidence',
  'Summarizing real reviews & calculating trust score',
] as const;

interface StatusStreamProps {
  currentStepIndex: number; // 0 to 3, or 4 if all completed
  className?: string;
}

export function StatusStream({ currentStepIndex, className }: StatusStreamProps) {
  return (
    <div
      className={`p-4 rounded-2xl border border-[var(--v-outline)]20 space-y-2.5 my-3 ${className || ''}`}
      style={{ backgroundColor: 'var(--v-surface)' }}
    >
      <div className="text-xs font-semibold text-[var(--v-text-muted)] uppercase tracking-wider mb-1">
        Verification Progress
      </div>

      <div className="space-y-2">
        {VERDICT_STEPS.map((step, idx) => {
          const isDone = currentStepIndex > idx;
          const isCurrent = currentStepIndex === idx;

          return (
            <div key={idx} className="flex items-center gap-2.5 text-xs transition-opacity duration-200">
              {isDone ? (
                <MdCheckCircle size={18} className="text-[var(--v-green)] shrink-0" />
              ) : isCurrent ? (
                <div className="w-4 h-4 rounded-full border-2 border-[var(--v-blue)] border-t-transparent animate-spin shrink-0 ml-0.5 mr-0.5" />
              ) : (
                <MdRadioButtonUnchecked size={16} className="text-[var(--v-text-muted)] shrink-0 ml-0.5 mr-0.5 opacity-50" />
              )}

              <span
                className={`transition-colors ${
                  isDone
                    ? 'text-[var(--v-text-primary)] font-medium'
                    : isCurrent
                    ? 'text-[var(--v-text-primary)] font-semibold'
                    : 'text-[var(--v-text-muted)] opacity-60'
                }`}
              >
                {step}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

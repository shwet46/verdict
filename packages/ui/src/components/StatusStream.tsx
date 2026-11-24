import React from 'react';
import { MdCheckCircle, MdRadioButtonUnchecked } from 'react-icons/md';

export const VERDICT_STEPS = [
  'Understanding your request & product constraints',
  'Searching internet for matching products',
  'Analyzing product page, Reddit & social reviews',
  'Evaluating specifications & issuing verdicts',
] as const;

interface StatusStreamProps {
  currentStepIndex?: number | null; // null or >= 4 means all complete
  steps?: string[];
  className?: string;
  isCompleted?: boolean;
}

export function StatusStream({
  currentStepIndex = null,
  steps = [...VERDICT_STEPS],
  className = '',
  isCompleted = false,
}: StatusStreamProps) {
  const allCompleted = isCompleted || currentStepIndex === null || currentStepIndex >= steps.length;

  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border border-[#282A2C] bg-[#1A1A1C] my-3.5 ${className}`}
    >
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3 text-xs">
        {steps.map((step, idx) => {
          const isDone = allCompleted || (currentStepIndex !== null && currentStepIndex > idx);
          const isCurrent = !allCompleted && currentStepIndex === idx;

          return (
            <div key={idx} className="flex items-center gap-2.5 transition-opacity duration-200">
              {isDone ? (
                <MdCheckCircle size={16} className="text-[#34A853] shrink-0" />
              ) : isCurrent ? (
                <div className="w-3.5 h-3.5 rounded-full border-2 border-[#4285F4] border-t-transparent animate-spin shrink-0" />
              ) : (
                <MdRadioButtonUnchecked size={15} className="text-[#8E918F] shrink-0 opacity-40" />
              )}

              <span
                className={`transition-colors text-xs ${
                  isDone
                    ? 'text-[#E3E3E3] font-normal'
                    : isCurrent
                    ? 'text-[#E3E3E3] font-medium'
                    : 'text-[#8E918F] opacity-60'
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

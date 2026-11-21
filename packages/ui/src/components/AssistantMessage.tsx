import React, { useState } from 'react';
import {
  MdContentCopy,
  MdCheck,
  MdRefresh,
  MdLaunch,
} from 'react-icons/md';
import { VerdictLogo } from './VerdictLogo';
import { InferenceBadge } from './InferenceBadge';
import type { InferenceSourceType, GroundingMetadata } from '@verdict/core';

interface AssistantMessageProps {
  content?: string;
  children?: React.ReactNode;
  inferenceSource?: InferenceSourceType;
  groundingMeta?: GroundingMetadata;
  suggestionChips?: string[];
  onSelectSuggestion?: (suggestion: string) => void;
  onRetry?: () => void;
  isStreaming?: boolean;
}

export function AssistantMessage({
  content,
  children,
  inferenceSource,
  groundingMeta,
  suggestionChips,
  onSelectSuggestion,
  onRetry,
  isStreaming = false,
}: AssistantMessageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="w-full my-6 flex items-start gap-4 text-sm leading-relaxed">
      {/* Left Shield Icon */}
      <div className="shrink-0 mt-0.5">
        <VerdictLogo size={28} />
      </div>

      {/* Main Body */}
      <div className="flex-1 min-w-0 space-y-3">
        {/* Streaming text or markdown */}
        {content && (
          <div className="text-[var(--v-text-primary)] whitespace-pre-wrap leading-relaxed">
            {content}
            {isStreaming && (
              <span className="inline-block w-1.5 h-4 ml-1 bg-[var(--v-blue)] animate-pulse align-middle" />
            )}
          </div>
        )}

        {/* Child interactive components (Requirement chips, Verdict cards, Status stream) */}
        {children}

        {/* Google Search Grounding Entry Point (Mandatory when Search Grounding used) */}
        {groundingMeta?.searchEntryPointHtml && (
          <div
            className="my-3 text-xs bg-[var(--v-surface)] p-3 rounded-xl border border-[var(--v-outline)]20"
            dangerouslySetInnerHTML={{ __html: groundingMeta.searchEntryPointHtml }}
          />
        )}

        {/* Grounding Source Chunks */}
        {groundingMeta?.groundingChunks && groundingMeta.groundingChunks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[var(--v-text-muted)]">
            <span className="font-medium">Sources:</span>
            {groundingMeta.groundingChunks.map((chunk, idx) => {
              if (!chunk.web) return null;
              return (
                <a
                  key={idx}
                  href={chunk.web.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--v-surface)] hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] hover:text-[var(--v-blue)] transition-colors"
                >
                  <span className="truncate max-w-[140px]">{chunk.web.title || chunk.web.uri}</span>
                  <MdLaunch size={11} className="shrink-0 opacity-70" />
                </a>
              );
            })}
          </div>
        )}

        {/* Suggestion follow-up chips */}
        {suggestionChips && suggestionChips.length > 0 && !isStreaming && (
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {suggestionChips.map((sug, i) => (
              <button
                key={i}
                type="button"
                onClick={() => onSelectSuggestion?.(sug)}
                className="px-3 py-1.5 rounded-full text-xs font-medium bg-[var(--v-surface-high)] hover:bg-[var(--v-surface-highest)] text-[var(--v-text-secondary)] hover:text-[var(--v-text-primary)] border border-[var(--v-outline)]20 transition-colors"
              >
                {sug}
              </button>
            ))}
          </div>
        )}

        {/* Compact Footer: Inference Badge + Copy + Retry */}
        {!isStreaming && (
          <div className="flex items-center gap-2 pt-2 text-xs text-[var(--v-text-muted)] select-none">
            {inferenceSource && <InferenceBadge source={inferenceSource} />}

            {content && (
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 p-1.5 rounded-lg hover:bg-[var(--v-surface-high)] text-[var(--v-text-muted)] hover:text-[var(--v-text-primary)] transition-colors ml-1"
                title={copied ? 'Copied to clipboard' : 'Copy response'}
              >
                {copied ? <MdCheck size={14} className="text-[var(--v-green)]" /> : <MdContentCopy size={14} />}
                <span className="text-[11px]">{copied ? 'Copied' : 'Copy'}</span>
              </button>
            )}

            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 p-1.5 rounded-lg hover:bg-[var(--v-surface-high)] text-[var(--v-text-muted)] hover:text-[var(--v-text-primary)] transition-colors"
                title="Retry verification"
              >
                <MdRefresh size={14} />
                <span className="text-[11px]">Retry</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

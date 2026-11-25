import React, { useState } from 'react';
import {
  MdContentCopy,
  MdCheck,
  MdRefresh,
  MdLaunch,
} from 'react-icons/md';
import { VerdictLogo } from './VerdictLogo';
import { InferenceBadge } from './InferenceBadge';
import { MarkdownContent } from './MarkdownContent';
import type { InferenceSourceType, GroundingMetadata } from '@verdict/core';

function isRedditSource(uri: string, title: string): boolean {
  const normalizedTitle = title.trim();
  if (/reddit\b/i.test(normalizedTitle) || /\br\/[\w-]+/i.test(normalizedTitle)) {
    return true;
  }

  try {
    const hostname = new URL(uri).hostname.toLowerCase();
    return (
      hostname === 'reddit.com' ||
      hostname.endsWith('.reddit.com') ||
      hostname === 'redd.it' ||
      hostname.endsWith('.redd.it')
    );
  } catch {
    return false;
  }
}

interface AssistantMessageProps {
  content?: string;
  children?: React.ReactNode;
  inferenceSource?: InferenceSourceType;
  latencyMs?: number;
  customBadgeLabel?: string;
  groundingMeta?: GroundingMetadata;
  suggestionChips?: string[];
  onSelectSuggestion?: (suggestion: string) => void;
  onRetry?: () => void;
  isStreaming?: boolean;
  className?: string;
}

export function AssistantMessage({
  content,
  children,
  inferenceSource = 'ON_DEVICE',
  latencyMs,
  customBadgeLabel,
  groundingMeta,
  suggestionChips,
  onSelectSuggestion,
  onRetry,
  isStreaming = false,
  className = '',
}: AssistantMessageProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (!content) return;
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const hasGrounding = Boolean(
    groundingMeta?.groundingChunks?.length || groundingMeta?.searchEntryPointHtml,
  );
  const visibleGroundingChunks = (groundingMeta?.groundingChunks || []).filter(
    (chunk) =>
      chunk.web && !isRedditSource(chunk.web.uri, chunk.web.title || ''),
  );

  return (
    <div className={`w-full my-6 sm:my-8 text-sm sm:text-[15px] leading-relaxed space-y-3.5 ${className}`}>
      {/* Header Row: Verdict Logo + Title on Left, Inference / Latency Badge on Right */}
      <div className="flex items-center justify-between select-none">
        <div className="flex items-center gap-2.5">
          <VerdictLogo size={22} />
          <span className="font-semibold text-sm sm:text-base text-[#E3E3E3] tracking-tight">
            Verdict
          </span>
        </div>

        {/* Latency & Model Badge */}
        <InferenceBadge
          source={inferenceSource}
          latencyMs={latencyMs}
          customLabel={customBadgeLabel}
          hasGrounding={hasGrounding}
        />
      </div>

      {/* Main Body */}
      <div className="w-full space-y-3.5 pl-0 sm:pl-1">
        {/* Streaming text or markdown */}
        {content && (
          <MarkdownContent
            content={content}
            isStreaming={isStreaming}
          />
        )}

        {/* Child interactive components (Requirement chips, Verdict cards, Status stream) */}
        {children}

        {/* Google Search Grounding Entry Point */}
        {groundingMeta?.searchEntryPointHtml && (
          <div
            className="my-3 text-xs bg-[#1E1F20] p-3.5 rounded-2xl border border-[#282A2C]"
            dangerouslySetInnerHTML={{ __html: groundingMeta.searchEntryPointHtml }}
          />
        )}

        {/* Grounding Source Chunks */}
        {visibleGroundingChunks.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#8E918F]">
            <span className="font-medium text-[#C4C7C5]">Sources:</span>
            {visibleGroundingChunks.map((chunk, idx) => {
              if (!chunk.web) return null;
              return (
                <a
                  key={idx}
                  href={chunk.web.uri}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#8AB4F8] transition-colors border border-[#282A2C] hover:border-[#3C4043]"
                >
                  <span className="truncate max-w-[180px]">{chunk.web.title || chunk.web.uri}</span>
                  <MdLaunch size={12} className="shrink-0 opacity-70" />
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
                className="px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043] transition-all shadow-sm"
              >
                {sug}
              </button>
            ))}
          </div>
        )}

        {/* Compact Footer: Copy + Retry */}
        {!isStreaming && content && (
          <div className="flex items-center gap-2 pt-1 text-xs text-[#8E918F] select-none">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#1E1F20] text-[#8E918F] hover:text-[#E3E3E3] transition-colors"
              title={copied ? 'Copied to clipboard' : 'Copy response'}
            >
              {copied ? <MdCheck size={14} className="text-[#34A853]" /> : <MdContentCopy size={14} />}
              <span className="text-[11px]">{copied ? 'Copied' : 'Copy'}</span>
            </button>

            {onRetry && (
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-[#1E1F20] text-[#8E918F] hover:text-[#E3E3E3] transition-colors"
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

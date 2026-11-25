import React from 'react';
import { MdOpenInNew } from 'react-icons/md';

interface MarkdownContentProps {
  content: string;
  isStreaming?: boolean;
  className?: string;
}

/**
 * Tokenizes and renders inline markdown formatting:
 * - Bold: **text** or __text__
 * - Italic: *text* or _text_
 * - Inline code: `code`
 * - Links: [label](url)
 * - Line breaks: \n -> <br />
 */
function renderInline(text: string, keyPrefix: string): React.ReactNode[] {
  const tokenRegex =
    /(\[(?:[^\]]+)\]\(https?:\/\/[^\s)]+\)|\*\*(?!\s)[^*]+?(?<!\s)\*\*|__(?!\s)[^_]+?(?<!\s)__|`[^`]+`|\*(?!\s)[^*]+?(?<!\s)\*|_(?!\s)[^_]+?(?<!\s)_|\n)/g;

  const parts = text.split(tokenRegex);
  const elements: React.ReactNode[] = [];

  for (let i = 0; i < parts.length; i++) {
    const part = parts[i];
    if (!part) continue;

    const key = `${keyPrefix}-${i}`;

    // Link: [label](url)
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      const [, label, url] = linkMatch;
      elements.push(
        <a
          key={key}
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-0.5 font-medium text-[#8AB4F8] hover:text-[#A8C7FA] hover:underline transition-colors"
        >
          <span>{label}</span>
          <MdOpenInNew className="inline h-3 w-3 shrink-0 ml-0.5 opacity-80" />
        </a>,
      );
      continue;
    }

    // Bold: **text** or __text__
    if (
      (part.startsWith('**') && part.endsWith('**') && part.length >= 4) ||
      (part.startsWith('__') && part.endsWith('__') && part.length >= 4)
    ) {
      elements.push(
        <strong key={key} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>,
      );
      continue;
    }

    // Inline code: `code`
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      elements.push(
        <code
          key={key}
          className="rounded border border-[#3C4043] bg-[#282A2C] px-1.5 py-0.5 font-mono text-xs text-[#8AB4F8]"
        >
          {part.slice(1, -1)}
        </code>,
      );
      continue;
    }

    // Italic: *text* or _text_
    if (
      (part.startsWith('*') && part.endsWith('*') && part.length >= 2) ||
      (part.startsWith('_') && part.endsWith('_') && part.length >= 2)
    ) {
      elements.push(
        <em key={key} className="italic text-[#E3E3E3]">
          {part.slice(1, -1)}
        </em>,
      );
      continue;
    }

    // Newline: \n -> <br />
    if (part === '\n') {
      elements.push(<br key={key} />);
      continue;
    }

    // Regular plain text
    elements.push(<React.Fragment key={key}>{part}</React.Fragment>);
  }

  return elements;
}

type ParsedBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'blockquote'; lines: string[] }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'p'; text: string };

function parseMarkdownBlocks(text: string): ParsedBlock[] {
  const lines = text.split(/\r?\n/);
  const blocks: ParsedBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Heading: #, ##, ###
    const headingMatch = trimmed.match(/^(#{1,6})\s+(.*)$/);
    if (headingMatch) {
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2],
      });
      i++;
      continue;
    }

    // Blockquote: lines starting with >
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      blocks.push({ type: 'blockquote', lines: quoteLines });
      continue;
    }

    // Unordered List: lines starting with "- " or "* "
    if (/^[\s]*[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[\s]*[-*]\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[\s]*[-*]\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered List: lines starting with digit + ". "
    if (/^[\s]*\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[\s]*\d+\.\s+/.test(lines[i])) {
        items.push(lines[i].replace(/^[\s]*\d+\.\s+/, ''));
        i++;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph: collect lines until blank line or next structural element
    const pLines: string[] = [];
    while (i < lines.length) {
      const current = lines[i];
      const curTrimmed = current.trim();
      if (!curTrimmed) break;
      if (
        /^#{1,6}\s+/.test(curTrimmed) ||
        curTrimmed.startsWith('>') ||
        /^[\s]*[-*]\s+/.test(current) ||
        /^[\s]*\d+\.\s+/.test(current)
      ) {
        break;
      }
      pLines.push(current);
      i++;
    }

    if (pLines.length > 0) {
      blocks.push({ type: 'p', text: pLines.join('\n') });
    }
  }

  return blocks;
}

/**
 * Lightweight, robust markdown renderer tailored for chat assistant responses:
 * - Code fences (```lang ... ```)
 * - Headings (#, ##, ###)
 * - Blockquotes (> )
 * - Lists (- , * , 1. )
 * - Paragraphs with inline bold (**text**), italic (*text*), code (`code`), and links ([text](url))
 * - Seamless streaming cursor integration
 */
export function MarkdownContent({
  content,
  isStreaming = false,
  className = '',
}: MarkdownContentProps) {
  if (!content && !isStreaming) return null;

  // Split into code-block sections vs regular markdown blocks
  const codeBlockRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  const sections: Array<
    | { type: 'code'; lang: string; code: string }
    | { type: 'markdown'; text: string }
  > = [];

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = codeBlockRegex.exec(content)) !== null) {
    if (match.index > lastIndex) {
      sections.push({
        type: 'markdown',
        text: content.slice(lastIndex, match.index),
      });
    }
    sections.push({
      type: 'code',
      lang: match[1]?.trim() || '',
      code: match[2]?.replace(/\n$/, '') || '',
    });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < content.length) {
    sections.push({
      type: 'markdown',
      text: content.slice(lastIndex),
    });
  }

  if (sections.length === 0 && isStreaming) {
    return (
      <div className={`text-xs sm:text-sm text-[#E3E3E3] ${className}`}>
        <span className="inline-block w-1.5 h-4 ml-1.5 bg-[#4285F4] animate-pulse align-middle rounded-full" />
      </div>
    );
  }

  const renderedBlocks: React.ReactNode[] = [];

  sections.forEach((section, sIdx) => {
    if (section.type === 'code') {
      renderedBlocks.push(
        <div
          key={`code-${sIdx}`}
          className="my-3 overflow-hidden rounded-xl border border-[#3C4043] bg-[#1E1F20]"
        >
          {section.lang && (
            <div className="border-b border-[#282A2C] bg-[#171819] px-3.5 py-1.5 text-[11px] font-mono text-[#8E918F]">
              <span>{section.lang}</span>
            </div>
          )}
          <pre className="overflow-x-auto p-3.5 text-xs font-mono text-[#E3E3E3] leading-relaxed">
            <code>{section.code}</code>
          </pre>
        </div>,
      );
      return;
    }

    const blocks = parseMarkdownBlocks(section.text);

    blocks.forEach((block, bIdx) => {
      const blockKey = `blk-${sIdx}-${bIdx}`;

      if (block.type === 'heading') {
        if (block.level === 1) {
          renderedBlocks.push(
            <h1
              key={blockKey}
              className="mt-4 mb-2 text-lg font-bold text-white"
            >
              {renderInline(block.text, `${blockKey}-h1`)}
            </h1>,
          );
        } else if (block.level === 2) {
          renderedBlocks.push(
            <h2
              key={blockKey}
              className="mt-3.5 mb-1.5 text-base font-semibold text-white"
            >
              {renderInline(block.text, `${blockKey}-h2`)}
            </h2>,
          );
        } else {
          renderedBlocks.push(
            <h3
              key={blockKey}
              className="mt-3 mb-1 text-sm font-semibold text-[#E3E3E3]"
            >
              {renderInline(block.text, `${blockKey}-h3`)}
            </h3>,
          );
        }
        return;
      }

      if (block.type === 'blockquote') {
        renderedBlocks.push(
          <blockquote
            key={blockKey}
            className="my-2.5 border-l-2 border-[#4285F4] pl-3 py-1 text-xs sm:text-sm text-[#C4C7C5] italic"
          >
            {renderInline(block.lines.join('\n'), `${blockKey}-quote`)}
          </blockquote>,
        );
        return;
      }

      if (block.type === 'ul') {
        renderedBlocks.push(
          <ul
            key={blockKey}
            className="my-2.5 space-y-1 pl-5 list-disc text-xs sm:text-sm text-[#E3E3E3]"
          >
            {block.items.map((item, lIdx) => (
              <li key={`${blockKey}-li-${lIdx}`} className="leading-relaxed">
                {renderInline(item, `${blockKey}-item-${lIdx}`)}
              </li>
            ))}
          </ul>,
        );
        return;
      }

      if (block.type === 'ol') {
        renderedBlocks.push(
          <ol
            key={blockKey}
            className="my-2.5 space-y-1 pl-5 list-decimal text-xs sm:text-sm text-[#E3E3E3]"
          >
            {block.items.map((item, lIdx) => (
              <li key={`${blockKey}-oli-${lIdx}`} className="leading-relaxed">
                {renderInline(item, `${blockKey}-oitem-${lIdx}`)}
              </li>
            ))}
          </ol>,
        );
        return;
      }

      // Paragraph
      renderedBlocks.push(
        <p
          key={blockKey}
          className="my-2 first:mt-0 last:mb-0 leading-relaxed sm:leading-7 text-xs sm:text-sm text-[#E3E3E3]"
        >
          {renderInline(block.text, `${blockKey}-p`)}
        </p>,
      );
    });
  });

  return (
    <div className={`space-y-2 text-xs sm:text-sm text-[#E3E3E3] ${className}`}>
      {renderedBlocks}
      {isStreaming && (
        <span className="inline-block w-1.5 h-4 ml-1.5 bg-[#4285F4] animate-pulse align-middle rounded-full" />
      )}
    </div>
  );
}

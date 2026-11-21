import React from 'react';

interface UserMessageBubbleProps {
  content: string;
  imageUrls?: string[];
}

export function UserMessageBubble({ content, imageUrls }: UserMessageBubbleProps) {
  return (
    <div className="flex justify-end w-full my-4">
      <div
        className="max-w-[75%] sm:max-w-[70%] rounded-[24px] px-5 py-3.5 space-y-2.5 text-sm leading-relaxed"
        style={{
          backgroundColor: 'var(--v-surface-high)',
          color: 'var(--v-text-primary)',
        }}
      >
        {/* Attached images */}
        {imageUrls && imageUrls.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-0.5">
            {imageUrls.map((url, i) => (
              <img
                key={i}
                src={url}
                alt="User upload"
                className="max-h-48 max-w-full rounded-2xl object-cover border border-[var(--v-outline)]20"
              />
            ))}
          </div>
        )}

        {/* Text */}
        {content && <p className="whitespace-pre-wrap">{content}</p>}
      </div>
    </div>
  );
}

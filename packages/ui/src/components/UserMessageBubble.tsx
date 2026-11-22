import React from 'react';
import { MdImage } from 'react-icons/md';

interface UserMessageBubbleProps {
  content: string;
  imageUrls?: string[];
  imageFileName?: string;
  className?: string;
}

export function UserMessageBubble({
  content,
  imageUrls,
  imageFileName,
  className = '',
}: UserMessageBubbleProps) {
  const hasImages = imageUrls && imageUrls.length > 0;
  const fileName = imageFileName || 'pinterest-huggie-reference.jpg';

  return (
    <div className={`w-full my-6 select-none ${className}`}>
      <div className="w-full space-y-3.5 rounded-[24px] border border-[#282A2C] bg-[#1E1F20] p-5 sm:p-6 shadow-sm">
        {/* Attached image preview pill if present */}
        {hasImages && (
          <div className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-[#131314] border border-[#282A2C] text-xs text-[#E3E3E3]">
            {imageUrls[0] ? (
              <img
                src={imageUrls[0]}
                alt={fileName}
                className="w-7 h-7 rounded-lg object-cover border border-[#282A2C]"
              />
            ) : (
              <MdImage size={18} className="text-[#8E918F]" />
            )}
            <span className="font-mono text-xs text-[#C4C7C5] truncate max-w-[240px]">
              {fileName}
            </span>
          </div>
        )}

        {/* User Prompt Text */}
        {content && (
          <p className="whitespace-pre-wrap text-sm sm:text-[15px] leading-relaxed text-[#E3E3E3]">
            {content}
          </p>
        )}
      </div>
    </div>
  );
}

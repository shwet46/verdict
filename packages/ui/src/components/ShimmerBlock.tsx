import React from 'react';
import { ShimmerBar } from './ShimmerBar';

interface ShimmerBlockProps {
  lines?: number;
  className?: string;
}

export function ShimmerBlock({ lines = 3, className }: ShimmerBlockProps) {
  return (
    <div className={`flex flex-col gap-3 ${className || ''}`} aria-label="Loading content">
      {Array.from({ length: lines }).map((_, i) => (
        <ShimmerBar
          key={i}
          width={i === lines - 1 ? '60%' : '100%'}
          height="14px"
        />
      ))}
    </div>
  );
}

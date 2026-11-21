import React from 'react';

interface ShimmerBarProps {
  width?: string;
  height?: string;
  className?: string;
}

export function ShimmerBar({ width = '100%', height = '16px', className }: ShimmerBarProps) {
  return (
    <div
      className={`shimmer-bar ${className || ''}`}
      style={{ width, height, borderRadius: '8px' }}
      aria-hidden="true"
    />
  );
}

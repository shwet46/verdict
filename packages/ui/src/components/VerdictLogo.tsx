import React from 'react';

interface VerdictLogoProps {
  size?: number;
  className?: string;
}

export function VerdictLogo({ size = 32, className }: VerdictLogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-label="Verdict logo"
    >
      <defs>
        <linearGradient id="verdict-gradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#4285F4" />
          <stop offset="50%" stopColor="#9B72CB" />
          <stop offset="100%" stopColor="#D96570" />
        </linearGradient>
      </defs>
      {/* Shield */}
      <path
        d="M24 4L6 12V22C6 33.1 13.68 43.32 24 46C34.32 43.32 42 33.1 42 22V12L24 4Z"
        fill="url(#verdict-gradient)"
        opacity="0.15"
      />
      <path
        d="M24 4L6 12V22C6 33.1 13.68 43.32 24 46C34.32 43.32 42 33.1 42 22V12L24 4Z"
        stroke="url(#verdict-gradient)"
        strokeWidth="2.5"
        fill="none"
      />
      {/* Checkmark */}
      <path
        d="M16 24L22 30L34 18"
        stroke="url(#verdict-gradient)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

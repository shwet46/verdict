import React from 'react';

interface AnimatedGradientSvgProps {
  colors?: string[];
  className?: string;
}

export function AnimatedGradientSvg({
  colors = ['#4285F4', '#9B72CB', '#D96570', '#1A73E8'],
  className = '',
}: AnimatedGradientSvgProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    >
      {/* SVG filter definition for smooth blend */}
      <svg className="absolute w-0 h-0" aria-hidden="true">
        <defs>
          <filter id="gemini-blur" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="60" />
          </filter>
        </defs>
      </svg>

      {/* Floating fluid orbs */}
      <div className="absolute inset-0 flex items-center justify-center opacity-45 mix-blend-screen filter blur-3xl">
        <div
          className="gemini-float-1 absolute w-[420px] h-[320px] rounded-full"
          style={{
            background: `radial-gradient(circle, ${colors[0]} 0%, transparent 70%)`,
            top: '15%',
            left: '20%',
          }}
        />
        <div
          className="gemini-float-2 absolute w-[480px] h-[360px] rounded-full"
          style={{
            background: `radial-gradient(circle, ${colors[1]} 0%, transparent 70%)`,
            top: '30%',
            right: '18%',
          }}
        />
        <div
          className="gemini-float-3 absolute w-[400px] h-[300px] rounded-full"
          style={{
            background: `radial-gradient(circle, ${colors[2]} 0%, transparent 70%)`,
            bottom: '20%',
            left: '35%',
          }}
        />
      </div>
    </div>
  );
}

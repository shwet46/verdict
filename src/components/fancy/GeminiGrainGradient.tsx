import React from 'react';

interface GeminiGrainGradientProps {
  className?: string;
  children?: React.ReactNode;
  intensity?: 'subtle' | 'vibrant' | 'ambient';
  speed?: 'slow' | 'normal' | 'fast';
  showGrain?: boolean;
}

/**
 * GeminiGrainGradient
 * A moving multi-layer Google Gemini fluid mesh gradient with an authentic
 * analog film grain / noise texture overlay.
 */
export function GeminiGrainGradient({
  className = '',
  children,
  intensity = 'vibrant',
  speed = 'normal',
  showGrain = true,
}: GeminiGrainGradientProps) {
  const opacityMap = {
    subtle: 'opacity-40',
    vibrant: 'opacity-75',
    ambient: 'opacity-25',
  };

  const animDuration = {
    slow: 'duration-[24s]',
    normal: 'duration-[16s]',
    fast: 'duration-[10s]',
  };

  return (
    <div className={`relative overflow-hidden ${className}`}>
      {/* Background canvas */}
      <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[#131314]">
        {/* SVG Film Grain Filter */}
        {showGrain && (
          <svg className="hidden" aria-hidden="true">
            <defs>
              <filter id="gemini-noise-filter">
                <feTurbulence
                  type="fractalNoise"
                  baseFrequency="0.75"
                  numOctaves="3"
                  stitchTiles="stitch"
                />
                <feColorMatrix type="saturate" values="0" />
              </filter>
            </defs>
          </svg>
        )}

        {/* Ambient base glow */}
        <div className="absolute inset-0 bg-radial from-[#1E1F20]/60 via-[#131314] to-[#131314]" />

        {/* Dynamic moving fluid gradient orbs */}
        <div
          className={`absolute inset-0 flex items-center justify-center filter blur-[80px] sm:blur-[110px] ${opacityMap[intensity]} mix-blend-screen transition-opacity ${animDuration[speed]}`}
        >
          {/* Orb 1 - Google Blue */}
          <div
            className="gemini-float-1 absolute w-[360px] sm:w-[540px] h-[300px] sm:h-[440px] rounded-full"
            style={{
              background: 'radial-gradient(circle, #4285F4 0%, rgba(66, 133, 244, 0.4) 45%, transparent 70%)',
              top: '10%',
              left: '15%',
            }}
          />

          {/* Orb 2 - Gemini Purple / Violet */}
          <div
            className="gemini-float-2 absolute w-[380px] sm:w-[580px] h-[320px] sm:h-[480px] rounded-full"
            style={{
              background: 'radial-gradient(circle, #9B72CB 0%, rgba(155, 114, 203, 0.4) 45%, transparent 70%)',
              top: '25%',
              right: '12%',
            }}
          />

          {/* Orb 3 - Gemini Coral / Rose */}
          <div
            className="gemini-float-3 absolute w-[320px] sm:w-[500px] h-[280px] sm:h-[400px] rounded-full"
            style={{
              background: 'radial-gradient(circle, #D96570 0%, rgba(217, 101, 112, 0.35) 50%, transparent 70%)',
              bottom: '15%',
              left: '25%',
            }}
          />

          {/* Orb 4 - Deep Accent Indigo / Yellow highlight */}
          <div
            className="gemini-float-1 absolute w-[280px] sm:w-[420px] h-[240px] sm:h-[360px] rounded-full"
            style={{
              background: 'radial-gradient(circle, #1A73E8 0%, rgba(251, 188, 4, 0.25) 40%, transparent 70%)',
              bottom: '20%',
              right: '25%',
              animationDelay: '-6s',
            }}
          />
        </div>

        {/* Grain / Noise Texture Overlay */}
        {showGrain && (
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.22] mix-blend-overlay"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'repeat',
            }}
          />
        )}

        {/* Subtle grid pattern for technical precision */}
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.04]"
          style={{
            backgroundImage:
              'linear-gradient(rgba(255, 255, 255, 0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255, 255, 255, 0.1) 1px, transparent 1px)',
            backgroundSize: '48px 48px',
          }}
        />
      </div>

      {/* Foreground content */}
      {children}
    </div>
  );
}

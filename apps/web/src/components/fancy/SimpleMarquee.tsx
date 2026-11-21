import React, { useState } from 'react';

interface SimpleMarqueeProps {
  children: React.ReactNode;
  direction?: 'left' | 'right';
  speed?: number; // seconds for full cycle
  pauseOnHover?: boolean;
  className?: string;
}

export function SimpleMarquee({
  children,
  direction = 'left',
  speed = 28,
  pauseOnHover = true,
  className = '',
}: SimpleMarqueeProps) {
  const [isPaused, setIsPaused] = useState(false);

  return (
    <div
      className={`relative w-full overflow-hidden select-none [mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)] [-webkit-mask-image:linear-gradient(to_right,transparent_0%,black_10%,black_90%,transparent_100%)] ${className}`}
      onMouseEnter={() => pauseOnHover && setIsPaused(true)}
      onMouseLeave={() => pauseOnHover && setIsPaused(false)}
    >
      <div
        className="flex w-max"
        style={{
          animation: `marquee-${direction} ${speed}s linear infinite`,
          animationPlayState: isPaused ? 'paused' : 'running',
          willChange: 'transform',
        }}
      >
        <div className="flex shrink-0 items-center gap-4 sm:gap-6 pr-4 sm:pr-6">{children}</div>
        <div className="flex shrink-0 items-center gap-4 sm:gap-6 pr-4 sm:pr-6" aria-hidden="true">{children}</div>
        <div className="flex shrink-0 items-center gap-4 sm:gap-6 pr-4 sm:pr-6" aria-hidden="true">{children}</div>
        <div className="flex shrink-0 items-center gap-4 sm:gap-6 pr-4 sm:pr-6" aria-hidden="true">{children}</div>
      </div>
    </div>
  );
}

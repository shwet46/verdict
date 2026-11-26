import React, { useEffect, useRef, useState } from 'react';
import { useInView, animate } from 'framer-motion';

interface BasicNumberTickerProps {
  from?: number;
  target: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}

export function BasicNumberTicker({
  from = 0,
  target,
  duration = 1.8,
  prefix = '',
  suffix = '',
  className = '',
}: BasicNumberTickerProps) {
  const [displayValue, setDisplayValue] = useState(from);
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [hasStarted, setHasStarted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setHasStarted(true), 300);
    if (isInView) setHasStarted(true);
    return () => clearTimeout(timer);
  }, [isInView]);

  useEffect(() => {
    if (!hasStarted) return;

    const controls = animate(from, target, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (latest) => {
        setDisplayValue(Math.round(latest));
      },
    });

    return () => controls.stop();
  }, [hasStarted, from, target, duration]);

  return (
    <span ref={ref} className={`tabular-nums font-bold ${className}`}>
      {prefix}
      {displayValue}
      {suffix}
    </span>
  );
}

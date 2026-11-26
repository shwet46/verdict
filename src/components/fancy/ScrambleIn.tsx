import React, { useState, useEffect, useRef } from 'react';
import { useInView } from 'framer-motion';

interface ScrambleInProps {
  text: string;
  scrambleSpeed?: number;
  className?: string;
  characters?: string;
}

const DEFAULT_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*()_+-=[]{}|;:,.<>?';

export function ScrambleIn({
  text,
  scrambleSpeed = 35,
  className = '',
  characters = DEFAULT_CHARS,
}: ScrambleInProps) {
  const [displayText, setDisplayText] = useState('');
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setActive(true), 250);
    if (isInView) setActive(true);
    return () => clearTimeout(timer);
  }, [isInView]);

  useEffect(() => {
    if (!active) return;

    let iteration = 0;
    const maxIterations = text.length * 2;

    const interval = setInterval(() => {
      setDisplayText(
        text
          .split('')
          .map((char, index) => {
            if (char === ' ') return ' ';
            if (index < iteration / 2) {
              return text[index];
            }
            return characters[Math.floor(Math.random() * characters.length)];
          })
          .join('')
      );

      iteration++;
      if (iteration >= maxIterations) {
        setDisplayText(text);
        clearInterval(interval);
      }
    }, scrambleSpeed);

    return () => clearInterval(interval);
  }, [active, text, scrambleSpeed, characters]);

  return (
    <span ref={ref} className={`font-mono ${className}`}>
      {displayText || text}
    </span>
  );
}

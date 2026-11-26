import React, { useRef, useState, useEffect } from 'react';
import { motion, useInView } from 'framer-motion';

interface TextHighlighterProps {
  children: React.ReactNode;
  highlightColor?: string;
  className?: string;
}

export function TextHighlighter({
  children,
  highlightColor = 'rgba(66, 133, 244, 0.25)',
  className = '',
}: TextHighlighterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const isInView = useInView(ref, { once: true });
  const [active, setActive] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setActive(true), 250);
    if (isInView) setActive(true);
    return () => clearTimeout(timer);
  }, [isInView]);

  return (
    <span ref={ref} className={`relative inline-block font-semibold ${className}`}>
      <motion.span
        className="absolute inset-x-0 bottom-0 top-[18%] -z-10 rounded-md"
        style={{
          backgroundColor: highlightColor,
          boxDecorationBreak: 'clone',
          WebkitBoxDecorationBreak: 'clone',
        }}
        initial={{ scaleX: 0, originX: 0 }}
        animate={{ scaleX: active ? 1 : 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
      />
      <span className="relative z-10 px-1">{children}</span>
    </span>
  );
}

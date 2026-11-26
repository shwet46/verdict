import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';

interface ScrollAndSwapProps {
  primaryText: string;
  secondaryText: string;
  className?: string;
}

export function ScrollAndSwap({
  primaryText,
  secondaryText,
  className = '',
}: ScrollAndSwapProps) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ['start end', 'end start'],
  });

  const yPrimary = useTransform(scrollYProgress, [0.3, 0.6], ['0%', '-100%']);
  const opacityPrimary = useTransform(scrollYProgress, [0.3, 0.6], [1, 0]);

  const ySecondary = useTransform(scrollYProgress, [0.4, 0.7], ['100%', '0%']);
  const opacitySecondary = useTransform(scrollYProgress, [0.4, 0.7], [0, 1]);

  return (
    <span
      ref={containerRef}
      className={`relative inline-block overflow-hidden h-[1.3em] align-top select-none ${className}`}
    >
      <motion.span
        style={{ y: yPrimary, opacity: opacityPrimary }}
        className="block"
      >
        {primaryText}
      </motion.span>
      <motion.span
        style={{ y: ySecondary, opacity: opacitySecondary }}
        className="absolute top-0 left-0 block gradient-text"
      >
        {secondaryText}
      </motion.span>
    </span>
  );
}

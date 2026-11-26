import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface RandomLetterSwapProps {
  label: string;
  className?: string;
  staggerDuration?: number;
  isHovered?: boolean;
}

export function RandomLetterSwap({
  label,
  className = '',
  staggerDuration = 0.025,
  isHovered: externalHovered,
}: RandomLetterSwapProps) {
  const [internalHovered, setInternalHovered] = useState(false);
  const isHovered = externalHovered !== undefined ? externalHovered : internalHovered;

  return (
    <span
      className={`relative inline-flex items-baseline cursor-pointer select-none ${className}`}
      onMouseEnter={() => setInternalHovered(true)}
      onMouseLeave={() => setInternalHovered(false)}
    >
      {label.split('').map((char, index) => {
        if (char === ' ') {
          return <span key={index}>&nbsp;</span>;
        }

        return (
          <span key={index} className="relative inline-block overflow-hidden h-[1.25em] leading-tight">
            <motion.span
              animate={isHovered ? { y: '-100%' } : { y: '0%' }}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 20,
                delay: index * staggerDuration,
              }}
              className="inline-block"
            >
              {char}
            </motion.span>
            <motion.span
              aria-hidden="true"
              animate={isHovered ? { y: '0%' } : { y: '100%' }}
              transition={{
                type: 'spring',
                stiffness: 300,
                damping: 20,
                delay: index * staggerDuration,
              }}
              className="absolute left-0 top-0 inline-block text-[#8AB4F8]"
            >
              {char}
            </motion.span>
          </span>
        );
      })}
    </span>
  );
}

import React from 'react';
import { motion } from 'framer-motion';

interface VerticalCutRevealProps {
  children: string;
  reverse?: boolean;
  splitBy?: 'words' | 'characters';
  staggerDuration?: number;
  className?: string;
  itemClassName?: string;
}

export function VerticalCutReveal({
  children,
  reverse = false,
  splitBy = 'words',
  staggerDuration = 0.06,
  className = '',
  itemClassName = '',
}: VerticalCutRevealProps) {
  const items = splitBy === 'words' ? children.split(' ') : children.split('');

  return (
    <span className={`inline-flex flex-wrap items-baseline ${className}`}>
      {items.map((item, i) => (
        <span
          key={i}
          className="relative inline-block overflow-hidden"
          style={{ marginRight: splitBy === 'words' ? '0.28em' : '0' }}
        >
          <motion.span
            initial={{ y: reverse ? -28 : 28, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{
              delay: i * staggerDuration,
              type: 'spring',
              damping: 26,
              stiffness: 240,
            }}
            className={`inline-block ${itemClassName}`}
          >
            {item}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

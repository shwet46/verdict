import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface UnderlineAnimationProps {
  children: React.ReactNode;
  className?: string;
  underlineColor?: string;
  underlineHeight?: number;
}

export function UnderlineAnimation({
  children,
  className = '',
  underlineColor = '#E3E3E3',
  underlineHeight = 1,
}: UnderlineAnimationProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <span
      className={`relative inline-block cursor-pointer ${className}`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <span>{children}</span>
      <motion.span
        className="absolute bottom-0 left-0 w-full pointer-events-none"
        style={{
          background: underlineColor,
          height: `${underlineHeight}px`,
        }}
        initial={{ scaleX: 0, originX: 0 }}
        animate={{ scaleX: isHovered ? 1 : 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      />
    </span>
  );
}

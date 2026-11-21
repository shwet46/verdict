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
  underlineColor = 'linear-gradient(90deg, #4285F4, #9B72CB, #D96570)',
  underlineHeight = 2,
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
        className="absolute bottom-0 left-0 w-full"
        style={{
          background: underlineColor,
          height: `${underlineHeight}px`,
          borderRadius: '2px',
        }}
        initial={{ scaleX: 0, originX: 0 }}
        animate={{ scaleX: isHovered ? 1 : 0 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
      />
    </span>
  );
}

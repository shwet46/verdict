import React from 'react';

interface StickyFooterProps {
  children: React.ReactNode;
  className?: string;
}

export function StickyFooter({ children, className = '' }: StickyFooterProps) {
  return (
    <footer
      className={`sticky bottom-0 z-0 w-full overflow-hidden bg-[#131314] ${className}`}
      style={{
        borderTop: '1px solid rgba(68, 71, 70, 0.25)',
      }}
    >
      {children}
    </footer>
  );
}

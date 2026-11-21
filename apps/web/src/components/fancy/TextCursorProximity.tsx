import React, { useRef, useState, useEffect, useCallback } from 'react';

interface TextCursorProximityProps {
  children: string;
  radius?: number;
  className?: string;
  charClassName?: string;
}

export function TextCursorProximity({
  children,
  radius = 90,
  className = '',
  charClassName = '',
}: TextCursorProximityProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [mousePos, setMousePos] = useState<{ x: number; y: number } | null>(null);
  const charRefs = useRef<(HTMLSpanElement | null)[]>([]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    if (
      e.clientX < rect.left - radius ||
      e.clientX > rect.right + radius ||
      e.clientY < rect.top - radius ||
      e.clientY > rect.bottom + radius
    ) {
      setMousePos(null);
      return;
    }
    setMousePos({ x: e.clientX, y: e.clientY });
  }, [radius]);

  const handleMouseLeave = useCallback(() => {
    setMousePos(null);
  }, []);

  useEffect(() => {
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
    };
  }, [handleMouseMove]);

  return (
    <div
      ref={containerRef}
      onMouseLeave={handleMouseLeave}
      className={`inline-block select-none ${className}`}
    >
      {children.split('').map((char, index) => {
        if (char === ' ') {
          return <span key={index}> </span>;
        }

        let scale = 1;
        let colorWeight = 0;
        if (mousePos && charRefs.current[index]) {
          const charRect = charRefs.current[index]!.getBoundingClientRect();
          const charCenterX = charRect.left + charRect.width / 2;
          const charCenterY = charRect.top + charRect.height / 2;
          const dist = Math.hypot(mousePos.x - charCenterX, mousePos.y - charCenterY);

          if (dist < radius) {
            const factor = 1 - dist / radius;
            scale = 1 + factor * 0.28;
            colorWeight = factor;
          }
        }

        return (
          <span
            key={index}
            ref={(el) => {
              charRefs.current[index] = el;
            }}
            className={`inline-block transition-transform duration-100 ease-out ${charClassName}`}
            style={{
              transform: `scale(${scale})`,
              color: colorWeight > 0.3 ? '#8AB4F8' : undefined,
              textShadow: colorWeight > 0.4 ? '0 0 12px rgba(66, 133, 244, 0.4)' : undefined,
            }}
          >
            {char}
          </span>
        );
      })}
    </div>
  );
}

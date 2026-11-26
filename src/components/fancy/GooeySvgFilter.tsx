import React from 'react';

interface GooeySvgFilterProps {
  id?: string;
  strength?: number;
}

export function GooeySvgFilter({ id = 'gooey-filter', strength = 12 }: GooeySvgFilterProps) {
  return (
    <svg className="hidden pointer-events-none absolute h-0 w-0" aria-hidden="true">
      <defs>
        <filter id={id}>
          <feGaussianBlur in="SourceGraphic" stdDeviation={strength} result="blur" />
          <feColorMatrix
            in="blur"
            mode="matrix"
            values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 19 -9"
            result="goo"
          />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </defs>
    </svg>
  );
}

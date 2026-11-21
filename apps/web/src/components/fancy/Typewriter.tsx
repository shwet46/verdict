import React, { useState, useEffect } from 'react';

interface TypewriterProps {
  text: string | string[];
  speed?: number;
  deleteSpeed?: number;
  waitTime?: number;
  loop?: boolean;
  className?: string;
  cursorChar?: string;
}

export function Typewriter({
  text,
  speed = 45,
  deleteSpeed = 25,
  waitTime = 2000,
  loop = true,
  className = '',
  cursorChar = '|',
}: TypewriterProps) {
  const texts = Array.isArray(text) ? text : [text];
  const [currentTextIndex, setCurrentTextIndex] = useState(0);
  const [currentChars, setCurrentChars] = useState('');
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    const fullText = texts[currentTextIndex];

    if (!isDeleting) {
      if (currentChars.length < fullText.length) {
        const timeout = setTimeout(() => {
          setCurrentChars(fullText.slice(0, currentChars.length + 1));
        }, speed);
        return () => clearTimeout(timeout);
      } else {
        if (texts.length > 1 || loop) {
          const timeout = setTimeout(() => {
            setIsDeleting(true);
          }, waitTime);
          return () => clearTimeout(timeout);
        }
      }
    } else {
      if (currentChars.length > 0) {
        const timeout = setTimeout(() => {
          setCurrentChars(fullText.slice(0, currentChars.length - 1));
        }, deleteSpeed);
        return () => clearTimeout(timeout);
      } else {
        setIsDeleting(false);
        setCurrentTextIndex((prev) => (prev + 1) % texts.length);
      }
    }
  }, [currentChars, isDeleting, currentTextIndex, texts, speed, deleteSpeed, waitTime, loop]);

  return (
    <span className={`inline-flex items-baseline ${className}`}>
      <span>{currentChars}</span>
      <span className="inline-block animate-pulse text-[#4285F4] ml-0.5 font-light select-none">
        {cursorChar}
      </span>
    </span>
  );
}

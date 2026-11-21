import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { MdArrowForward, MdArrowBack } from 'react-icons/md';

export interface StackingCardItem {
  id: string | number;
  stepNumber: string;
  title: string;
  description: string;
  badge?: string;
  details?: string[];
  accentColor?: string;
}

interface StackingCardsProps {
  items: StackingCardItem[];
  className?: string;
}

export function StackingCards({ items, className = '' }: StackingCardsProps) {
  const [activeStep, setActiveStep] = useState(0);

  const handleNext = () => {
    setActiveStep((prev) => (prev + 1) % items.length);
  };

  const handlePrev = () => {
    setActiveStep((prev) => (prev - 1 + items.length) % items.length);
  };

  const currentItem = items[activeStep];

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Step Selector Chips */}
      <div className="flex flex-wrap items-center justify-center gap-2 pb-2">
        {items.map((item, idx) => {
          const isActive = idx === activeStep;
          return (
            <button
              key={item.id}
              onClick={() => setActiveStep(idx)}
              className={`flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                isActive
                  ? 'bg-[#4285F4] text-white shadow-md shadow-blue-500/20'
                  : 'bg-[#1E1F20] text-[#8E918F] hover:text-[#E3E3E3] border border-[#444746]/25 hover:border-[#444746]/50'
              }`}
            >
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold ${
                isActive ? 'bg-white/20 text-white' : 'bg-[#282A2C] text-[#C4C7C5]'
              }`}>
                {item.stepNumber}
              </span>
              <span>{item.title}</span>
            </button>
          );
        })}
      </div>

      {/* Main Card View with AnimatePresence */}
      <div className="relative min-h-[280px] sm:min-h-[240px] rounded-[22px] p-6 sm:p-8 bg-[#1E1F20] border border-[#444746]/35 shadow-2xl overflow-hidden">
        {/* Subtle background glow */}
        <div className="pointer-events-none absolute -top-12 -right-12 w-48 h-48 rounded-full bg-[#4285F4]/10 blur-3xl" />

        <AnimatePresence mode="wait">
          <motion.div
            key={currentItem.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.28, ease: 'easeOut' }}
            className="space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#444746]/20">
              <div className="flex items-center gap-3">
                <span className="flex items-center justify-center w-10 h-10 rounded-full bg-[#282A2C] border border-[#444746]/40 text-sm font-bold text-[#8AB4F8] shrink-0">
                  {currentItem.stepNumber}
                </span>
                <h3 className="text-xl sm:text-2xl font-bold text-[#E3E3E3] font-playfair tracking-wide">
                  {currentItem.title}
                </h3>
              </div>
              {currentItem.badge && (
                <span className="self-start px-2.5 py-1 rounded-full text-xs font-medium bg-[#282A2C] text-[#C4C7C5] border border-[#444746]/30">
                  {currentItem.badge}
                </span>
              )}
            </div>

            <p className="text-sm sm:text-base text-[#C4C7C5] leading-relaxed max-w-2xl">
              {currentItem.description}
            </p>

            {currentItem.details && currentItem.details.length > 0 && (
              <div className="pt-2 flex flex-wrap gap-2">
                {currentItem.details.map((detail, dIdx) => (
                  <span
                    key={dIdx}
                    className="inline-flex items-center text-xs px-2.5 py-1 rounded-full bg-[#131314] text-[#8E918F] border border-[#444746]/25"
                  >
                    • {detail}
                  </span>
                ))}
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        {/* Step Arrows */}
        <div className="pt-6 flex items-center justify-between border-t border-[#444746]/20 mt-4 text-xs text-[#8E918F]">
          <span>Step {activeStep + 1} of {items.length}</span>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrev}
              aria-label="Previous step"
              className="p-2 rounded-full bg-[#131314] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-white border border-[#444746]/25 transition-colors"
            >
              <MdArrowBack size={16} />
            </button>
            <button
              onClick={handleNext}
              aria-label="Next step"
              className="p-2 rounded-full bg-[#4285F4] hover:bg-[#3b78e7] text-white transition-colors"
            >
              <MdArrowForward size={16} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

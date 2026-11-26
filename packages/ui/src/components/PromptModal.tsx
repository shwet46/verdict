import React, { useEffect, useRef, useState } from 'react';
import { MdClose, MdEdit } from 'react-icons/md';

export interface PromptModalProps {
  isOpen: boolean;
  title: string;
  description?: string;
  initialValue?: string;
  placeholder?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: (value: string) => void | Promise<void>;
  onClose: () => void;
}

export function PromptModal({
  isOpen,
  title,
  description,
  initialValue = '',
  placeholder = '',
  confirmLabel = 'Save',
  cancelLabel = 'Cancel',
  onConfirm,
  onClose,
}: PromptModalProps) {
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setValue(initialValue);
      const timer = setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen, initialValue]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onConfirm(value.trim());
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-3xl border border-[#282A2C] bg-[#1E1F20] shadow-2xl p-6 space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-[#131314] flex items-center justify-center text-[#8AB4F8] border border-[#282A2C]">
              <MdEdit size={16} />
            </div>
            <h3 className="text-base font-semibold text-[#E3E3E3]">{title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#282A2C] text-[#8E918F] hover:text-white transition-colors cursor-pointer"
            title="Close"
            aria-label="Close"
          >
            <MdClose size={18} />
          </button>
        </div>

        {description && (
          <p className="text-xs text-[#8E918F] leading-relaxed">{description}</p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            className="w-full px-4 py-2.5 rounded-xl bg-[#131314] text-[#E3E3E3] border border-[#282A2C] focus:border-[#8AB4F8] focus:ring-1 focus:ring-[#8AB4F8]/40 outline-none text-sm placeholder-[#8E918F] transition-all"
          />

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-medium text-[#C4C7C5] hover:text-white hover:bg-[#282A2C] transition-colors cursor-pointer"
            >
              {cancelLabel}
            </button>
            <button
              type="submit"
              disabled={!value.trim()}
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#8AB4F8] hover:bg-[#A8C7FA] text-[#001D35] transition-all disabled:opacity-50 cursor-pointer shadow-sm"
            >
              {confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

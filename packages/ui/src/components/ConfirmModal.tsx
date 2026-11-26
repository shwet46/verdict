import React from 'react';
import { MdClose, MdWarningAmber, MdDeleteOutline } from 'react-icons/md';

export interface ConfirmModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => void | Promise<void>;
  onClose: () => void;
}

export function ConfirmModal({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  isDestructive = true,
  onConfirm,
  onClose,
}: ConfirmModalProps) {
  if (!isOpen) return null;

  const handleConfirm = () => {
    onConfirm();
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
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center border shrink-0 ${
                isDestructive
                  ? 'bg-[#EA4335]/15 text-[#EA4335] border-[#EA4335]/30'
                  : 'bg-[#8AB4F8]/15 text-[#8AB4F8] border-[#8AB4F8]/30'
              }`}
            >
              {isDestructive ? <MdDeleteOutline size={18} /> : <MdWarningAmber size={18} />}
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

        <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
          {description}
        </p>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full text-xs font-medium text-[#C4C7C5] hover:text-white hover:bg-[#282A2C] transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            className={`px-5 py-2 rounded-full text-xs font-semibold transition-all cursor-pointer shadow-sm ${
              isDestructive
                ? 'bg-[#EA4335] hover:bg-[#F28B82] text-white'
                : 'bg-[#8AB4F8] hover:bg-[#A8C7FA] text-[#001D35]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

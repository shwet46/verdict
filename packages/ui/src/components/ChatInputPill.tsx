import React, { useRef, useState } from 'react';
import {
  MdAddPhotoAlternate,
  MdSend,
  MdStopCircle,
  MdMemory,
  MdCloudQueue,
  MdClose,
  MdTune,
} from 'react-icons/md';
import type { RoutingPreference } from '@verdict/core';

interface ChatInputPillProps {
  onSendMessage: (
    text: string,
    image?: { base64: string; mimeType: string },
    mode?: RoutingPreference,
  ) => void;
  onStop?: () => void;
  isLoading?: boolean;
  routingPref?: RoutingPreference;
  onRoutingChange?: (pref: RoutingPreference) => void;
  placeholder?: string;
  disabled?: boolean;
}

export function ChatInputPill({
  onSendMessage,
  onStop,
  isLoading = false,
  routingPref = 'auto',
  onRoutingChange,
  placeholder = 'Describe a product, paste specs, or upload a picture...',
  disabled = false,
}: ChatInputPillProps) {
  const [text, setText] = useState('');
  const [imagePreview, setImagePreview] = useState<{ base64: string; mimeType: string; url: string } | null>(null);
  const [showModeMenu, setShowModeMenu] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.split(',')[1];
      setImagePreview({
        base64,
        mimeType: file.type || 'image/jpeg',
        url: result,
      });
    };
    reader.readAsDataURL(file);
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  const removeImage = () => {
    setImagePreview(null);
  };

  const handleSend = () => {
    if ((!text.trim() && !imagePreview) || isLoading || disabled) return;

    onSendMessage(
      text.trim(),
      imagePreview ? { base64: imagePreview.base64, mimeType: imagePreview.mimeType } : undefined,
      routingPref,
    );
    setText('');
    setImagePreview(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const modeIcons = {
    auto: MdTune,
    'on-device': MdMemory,
    cloud: MdCloudQueue,
  };
  const ModeIcon = modeIcons[routingPref] || MdTune;

  return (
    <div className="w-full max-w-[760px] mx-auto px-4 pb-4 pt-6 bg-gradient-to-t from-[var(--v-bg)] via-[var(--v-bg)] to-transparent">
      {/* Attached image preview */}
      {imagePreview && (
        <div className="mb-2 inline-flex items-center gap-2 p-1.5 pl-2 pr-3 rounded-xl bg-[var(--v-surface-high)] border border-[var(--v-outline)]30">
          <img
            src={imagePreview.url}
            alt="Attached preview"
            className="w-10 h-10 object-cover rounded-lg"
          />
          <span className="text-xs text-[var(--v-text-secondary)] font-medium">Image attached</span>
          <button
            type="button"
            onClick={removeImage}
            className="p-1 rounded-full hover:bg-[var(--v-surface-highest)] text-[var(--v-text-muted)] hover:text-[var(--v-text-primary)]"
            title="Remove image"
          >
            <MdClose size={16} />
          </button>
        </div>
      )}

      {/* Floating Pill Container */}
      <div
        className="flex items-end gap-2 p-2 pl-3 rounded-[28px] transition-shadow shadow-lg border border-[var(--v-outline)]25 focus-within:border-[var(--v-outline)] focus-within:shadow-[0_0_0_1px_var(--v-outline)]"
        style={{ backgroundColor: 'var(--v-surface)' }}
      >
        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />

        {/* Upload Image Button */}
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2 rounded-full hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] hover:text-[var(--v-text-primary)] transition-colors shrink-0 mb-0.5"
          title="Upload product image"
          disabled={disabled}
        >
          <MdAddPhotoAlternate size={22} />
        </button>

        {/* Text Area */}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          rows={1}
          disabled={disabled}
          className="flex-1 bg-transparent border-0 outline-none resize-none text-sm text-[var(--v-text-primary)] placeholder-[var(--v-text-muted)] py-2 max-h-36 overflow-y-auto leading-relaxed"
          style={{ minHeight: '38px' }}
        />

        {/* Right side controls: Mode Selector + Action Button */}
        <div className="flex items-center gap-1 shrink-0 mb-0.5 relative">
          {/* Mode Selector Toggle */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowModeMenu(!showModeMenu)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-medium hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] transition-colors"
              title={`Inference mode: ${routingPref}`}
            >
              <ModeIcon size={16} />
              <span className="capitalize hidden sm:inline">{routingPref}</span>
            </button>

            {/* Dropdown Menu */}
            {showModeMenu && (
              <div
                className="absolute bottom-full right-0 mb-2 py-1.5 w-36 rounded-2xl shadow-xl border border-[var(--v-outline)]25 z-50 overflow-hidden"
                style={{ backgroundColor: 'var(--v-surface-high)' }}
              >
                {(['auto', 'on-device', 'cloud'] as RoutingPreference[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => {
                      onRoutingChange?.(mode);
                      setShowModeMenu(false);
                    }}
                    className={`flex items-center gap-2 w-full px-3 py-2 text-xs text-left transition-colors ${
                      routingPref === mode
                        ? 'bg-[var(--v-surface-highest)] text-[var(--v-blue)] font-semibold'
                        : 'text-[var(--v-text-secondary)] hover:bg-[var(--v-surface-highest)] hover:text-[var(--v-text-primary)]'
                    }`}
                  >
                    {mode === 'auto' && <MdTune size={16} />}
                    {mode === 'on-device' && <MdMemory size={16} />}
                    {mode === 'cloud' && <MdCloudQueue size={16} />}
                    <span className="capitalize">{mode}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Send or Stop Button */}
          {isLoading ? (
            <button
              type="button"
              onClick={onStop}
              className="p-2 rounded-full hover:bg-[var(--v-red)]20 text-[var(--v-red)] transition-colors"
              title="Stop generating"
            >
              <MdStopCircle size={26} />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSend}
              disabled={(!text.trim() && !imagePreview) || disabled}
              className="p-2 rounded-full bg-[var(--v-blue)] text-white hover:opacity-90 transition-opacity disabled:opacity-40 disabled:hover:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              title="Send message"
            >
              <MdSend size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Bottom Disclaimer */}
      <div className="text-[11px] text-center text-[var(--v-text-muted)] mt-2">
        Verdict verifies seller claims and summarizes independent reviews using Firebase AI Logic.
      </div>
    </div>
  );
}

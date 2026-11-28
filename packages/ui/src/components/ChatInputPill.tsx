import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  MdAddPhotoAlternate,
  MdSend,
  MdStopCircle,
  MdAutoAwesome,
  MdMemory,
  MdCloudQueue,
  MdClose,
  MdMic,
} from 'react-icons/md';
import type { RoutingPreference } from '@verdict/core';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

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
  className?: string;
}

export function ChatInputPill({
  onSendMessage,
  onStop,
  isLoading = false,
  routingPref = 'auto',
  onRoutingChange,
  placeholder = 'Describe what you want to buy, paste a link, or attach a product photo...',
  disabled = false,
  className = '',
}: ChatInputPillProps) {
  const [text, setText] = useState('');
  const [imagePreview, setImagePreview] = useState<{
    base64: string;
    mimeType: string;
    url: string;
    name: string;
  } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [isSpeechSupported, setIsSpeechSupported] = useState(true);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  const baseTextRef = useRef('');

  useEffect(() => {
    setIsSpeechSupported(getSpeechRecognitionConstructor() !== null);
    return () => {
      recognitionRef.current?.abort();
      recognitionRef.current = null;
    };
  }, []);

  const stopVoiceInput = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }
    setIsListening(false);
  }, []);

  useEffect(() => {
    if (disabled && isListening) {
      stopVoiceInput();
    }
  }, [disabled, isListening, stopVoiceInput]);

  const toggleVoiceInput = () => {
    if (disabled || isLoading) return;

    if (isListening) {
      stopVoiceInput();
      return;
    }

    const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
    if (!SpeechRecognitionCtor) {
      setIsSpeechSupported(false);
      setVoiceError('Voice input is not supported in this browser.');
      return;
    }

    setVoiceError(null);
    baseTextRef.current = text;

    const recognition = new SpeechRecognitionCtor();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang =
      (typeof navigator !== 'undefined' && navigator.language) || 'en-US';

    recognition.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript ?? '';
      }
      const trimmedTranscript = transcript.trimStart();
      const base = baseTextRef.current;
      const needsSpace =
        base.length > 0 && !/\s$/.test(base) && trimmedTranscript.length > 0;
      setText(`${base}${needsSpace ? ' ' : ''}${trimmedTranscript}`);
    };

    recognition.onerror = (event) => {
      if (event.error === 'aborted') return;
      const errorMessages: Record<string, string> = {
        'not-allowed': 'Microphone permission was denied.',
        'service-not-allowed': 'Microphone access is not allowed.',
        'audio-capture': 'No microphone was found.',
        network: 'Network error during voice recognition.',
      };
      if (event.error !== 'no-speech') {
        setVoiceError(
          errorMessages[event.error] ?? 'Could not capture voice input.',
        );
      }
      recognitionRef.current = null;
      setIsListening(false);
    };

    recognition.onend = () => {
      recognitionRef.current = null;
      setIsListening(false);
      textareaRef.current?.focus();
    };

    try {
      recognitionRef.current = recognition;
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setVoiceError('Could not start voice input.');
    }
  };

  // Auto-resize textarea height as user types
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(
        Math.max(textareaRef.current.scrollHeight, 40),
        160,
      )}px`;
    }
  }, [text]);

  const processFile = (file: File) => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const maxDim = 1024;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.85);
          setImagePreview({
            base64: compressed.split(',')[1],
            mimeType: 'image/jpeg',
            url: compressed,
            name: file.name,
          });
          return;
        }
        setImagePreview({
          base64: dataUrl.split(',')[1],
          mimeType: file.type || 'image/jpeg',
          url: dataUrl,
          name: file.name,
        });
      };
      img.onerror = () => {
        setImagePreview({
          base64: dataUrl.split(',')[1],
          mimeType: file.type || 'image/jpeg',
          url: dataUrl,
          name: file.name,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
    e.target.value = '';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);

    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const removeImage = () => {
    setImagePreview(null);
  };

  const handleSend = () => {
    if ((!text.trim() && !imagePreview) || isLoading || disabled) return;

    if (isListening) {
      stopVoiceInput();
    }

    onSendMessage(
      text.trim(),
      imagePreview
        ? { base64: imagePreview.base64, mimeType: imagePreview.mimeType }
        : undefined,
      routingPref,
    );
    setText('');
    setImagePreview(null);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const hasContent = Boolean(text.trim() || imagePreview);

  return (
    <div
      className={`mx-auto w-full max-w-2xl px-4 pb-3 pt-1 select-none sm:px-5 ${className}`}
    >
      {/* Floating Gemini-style Input Container */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-[28px] border bg-[#1E1F20] transition-all duration-200 ${
          isDragging
            ? 'border-[#4285F4] bg-[#282A2C]/80 ring-2 ring-[#4285F4]/30'
            : 'border-[#282A2C]'
        }`}
      >
        {/* Hidden File Input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={handleImageUpload}
        />

        {/* Attached Image Thumbnail Chip (inside box, above text) */}
        {imagePreview && (
          <div className="px-5 pt-3 pb-0">
            <div className="inline-flex items-center gap-2 p-1 pl-1.5 pr-2.5 rounded-xl bg-[#131314] border border-[#282A2C] text-xs text-[#E3E3E3]">
              <img
                src={imagePreview.url}
                alt="Preview"
                className="w-7 h-7 rounded-lg object-cover border border-[#282A2C]"
              />
              <span className="truncate max-w-[180px] sm:max-w-xs text-xs text-[#E3E3E3]">
                {imagePreview.name}
              </span>
              <button
                type="button"
                onClick={removeImage}
                className="p-1 rounded-full text-[#8E918F] hover:text-[#E3E3E3] hover:bg-[#282A2C] transition-colors cursor-pointer"
                title="Remove photo"
              >
                <MdClose size={14} />
              </button>
            </div>
          </div>
        )}

        {/* Main Textarea */}
        <div className="px-4 pb-1 pt-2.5 sm:px-5">
          {voiceError && (
            <div className="mb-1.5 flex items-center justify-between gap-2 rounded-lg bg-[#EA4335]/10 px-2.5 py-1 text-xs text-[#F28B82]">
              <span>{voiceError}</span>
              <button
                type="button"
                onClick={() => setVoiceError(null)}
                className="text-[#F28B82]/80 hover:text-[#F28B82] cursor-pointer"
                aria-label="Dismiss voice error"
              >
                <MdClose size={14} />
              </button>
            </div>
          )}
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => {
              if (voiceError) setVoiceError(null);
              setText(e.target.value);
            }}
            onKeyDown={handleKeyDown}
            placeholder={
              isListening ? 'Listening... speak your query' : placeholder
            }
            rows={1}
            disabled={disabled}
            className="chat-input-textarea block min-h-[40px] max-h-40 w-full resize-none overflow-y-auto border-0 bg-transparent py-1.5 text-sm leading-6 text-[#E3E3E3] outline-none placeholder:text-[#8E918F]"
          />
        </div>

        {/* Bottom Action Row: Photo + All 3 Mode Pills + Send Button */}
        <div className="flex min-h-[44px] items-center justify-between gap-2 px-2.5 pb-2 pt-0.5 sm:px-3">
          {/* Left Toolbar: Photo Button + 3 Routing Mode Pills */}
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:gap-1.5">
            {/* Photo Button with Camera Icon & Label */}
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-normal text-[#C4C7C5] transition-colors hover:bg-[#282A2C] hover:text-[#E3E3E3] cursor-pointer"
              title="Add product photo or screenshot"
              disabled={disabled}
            >
              <MdAddPhotoAlternate size={17} className="shrink-0 text-[#8E918F]" />
              <span>Photo</span>
            </button>

            {/* Mode 1: Auto */}
            <button
              type="button"
              onClick={() => onRoutingChange?.('auto')}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-normal transition-colors cursor-pointer ${
                routingPref === 'auto'
                  ? 'bg-[#282A2C] text-[#E3E3E3] border border-[#3C4043]'
                  : 'text-[#8E918F] hover:text-[#C4C7C5] hover:bg-[#282A2C]/60 border border-transparent'
              }`}
              title="Auto: Gemini Nano on-device with Cloud fallback"
            >
              <MdAutoAwesome
                size={14}
                className={routingPref === 'auto' ? 'text-[#8AB4F8]' : 'text-[#8E918F]'}
              />
              <span>Auto</span>
            </button>

            {/* Mode 2: On-device */}
            <button
              type="button"
              onClick={() => onRoutingChange?.('on-device')}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-normal transition-colors cursor-pointer ${
                routingPref === 'on-device'
                  ? 'bg-[#282A2C] text-[#81C995] border border-[#3C4043]'
                  : 'text-[#8E918F] hover:text-[#C4C7C5] hover:bg-[#282A2C]/60 border border-transparent'
              }`}
              title="On-device: Gemini Nano local inference"
            >
              <MdMemory
                size={15}
                className={routingPref === 'on-device' ? 'text-[#81C995]' : 'text-[#8E918F]'}
              />
              <span>On-device</span>
            </button>

            {/* Mode 3: Cloud */}
            <button
              type="button"
              onClick={() => onRoutingChange?.('cloud')}
              className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-normal transition-colors cursor-pointer ${
                routingPref === 'cloud'
                  ? 'bg-[#282A2C] text-[#C58AF9] border border-[#3C4043]'
                  : 'text-[#8E918F] hover:text-[#C4C7C5] hover:bg-[#282A2C]/60 border border-transparent'
              }`}
              title="Cloud: Gemini 3.8 Flash with Search Grounding"
            >
              <MdCloudQueue
                size={15}
                className={routingPref === 'cloud' ? 'text-[#C58AF9]' : 'text-[#8E918F]'}
              />
              <span>Cloud</span>
            </button>
          </div>

          {/* Right: Voice Input + Circular Send / Stop Button */}
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={toggleVoiceInput}
              disabled={disabled || isLoading || !isSpeechSupported}
              aria-label={isListening ? 'Stop voice input' : 'Start voice input'}
              aria-pressed={isListening}
              title={
                !isSpeechSupported
                  ? 'Voice input is not supported in this browser'
                  : isListening
                    ? 'Stop voice input'
                    : 'Voice input'
              }
              className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full transition-all duration-150 ${
                disabled || isLoading || !isSpeechSupported
                  ? 'bg-[#282A2C] text-[#8E918F]/40 cursor-not-allowed'
                  : isListening
                    ? 'bg-[#EA4335]/20 text-[#EA4335] ring-2 ring-[#EA4335]/40 animate-pulse cursor-pointer'
                    : 'bg-[#282A2C] text-[#C4C7C5] hover:bg-[#333537] hover:text-[#E3E3E3] cursor-pointer'
              }`}
            >
              <MdMic size={18} />
            </button>

            {isLoading ? (
              <button
                type="button"
                onClick={onStop}
                className="flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full bg-[#EA4335]/20 text-[#EA4335] hover:bg-[#EA4335]/30 transition-colors cursor-pointer"
                title="Stop generation"
              >
                <MdStopCircle size={20} />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSend}
                disabled={!hasContent || disabled}
                className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-full transition-all duration-150 cursor-pointer ${
                  hasContent && !disabled
                    ? 'bg-[#333537] text-white hover:bg-[#3C4043] shadow active:scale-95'
                    : 'bg-[#282A2C] text-[#8E918F]/50 hover:text-[#8E918F]'
                }`}
                title="Send message"
              >
                <MdSend size={17} />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Centered Gemini-style Disclaimer */}
      <p className="text-[11px] text-center text-[#8E918F] mt-2.5 font-normal tracking-tight px-2">
        Verdict verifies product claims against cited evidence. Always check final seller checkout totals.
      </p>
    </div>
  );
}

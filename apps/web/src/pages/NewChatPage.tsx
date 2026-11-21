import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ChatInputPill } from '@verdict/ui';
import {
  createChat,
  addChatMessage,
  parseRequest,
  type RoutingPreference,
} from '@verdict/core';

const DEFAULT_SUGGESTIONS = [
  'Hypoallergenic titanium earrings under $40',
  'Minimalist running sneakers with wide toe box',
  'Ceramide barrier repair moisturizer fragrance-free',
  'Noise-cancelling over-ear headphones under $150',
];

export function NewChatPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [routingPref, setRoutingPref] = useState<RoutingPreference>('auto');

  const firstName = user?.displayName ? user.displayName.split(' ')[0] : 'Shopper';

  const handleStartVerification = async (
    prompt: string,
    image?: { base64: string; mimeType: string },
    mode: RoutingPreference = 'auto',
  ) => {
    if (!user || loading) return;
    setLoading(true);

    try {
      // 1. Create new chat in Firestore
      const chatId = await createChat(user.uid, prompt.slice(0, 45) || 'Verification');

      // 2. Add user message
      await addChatMessage(user.uid, chatId, {
        role: 'user',
        type: 'text',
        content: prompt,
        imageUrls: image ? [`data:${image.mimeType};base64,${image.base64}`] : undefined,
      });

      // 3. Immediately parse requirements with Firebase AI Logic
      const parseResult = await parseRequest(prompt, image, mode);

      // 4. Add assistant requirements response
      await addChatMessage(user.uid, chatId, {
        role: 'model',
        type: 'requirements',
        content: parseResult.data.productDescription,
        payload: {
          requirements: parseResult.data.requirements,
          needsClarification: parseResult.data.needsClarification,
          suggestedQuestions: parseResult.data.suggestedQuestions,
        },
        inferenceSource: parseResult.inferenceSource,
      });

      // Navigate to chat
      navigate(`/app/chat/${chatId}`);
    } catch (err: any) {
      console.error('Failed to start chat:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between h-screen overflow-hidden">
      {/* Top spacer */}
      <div className="h-12" />

      {/* Center Greeting & Suggestions */}
      <div className="w-full max-w-[760px] mx-auto px-6 text-center space-y-6">
        <div className="space-y-2">
          <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
            <span className="gradient-text">Hello, {firstName}</span>
          </h1>
          <p className="text-lg text-[var(--v-text-secondary)]">
            What are you looking to buy?
          </p>
        </div>

        {/* Suggestion Chips */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-4">
          {DEFAULT_SUGGESTIONS.map((suggestion, i) => (
            <button
              key={i}
              type="button"
              onClick={() => handleStartVerification(suggestion, undefined, routingPref)}
              disabled={loading}
              className="px-4 py-2.5 rounded-full text-xs sm:text-sm font-medium bg-[var(--v-surface)] hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] hover:text-[var(--v-text-primary)] border border-[var(--v-outline)]25 transition-all shadow-sm"
            >
              {suggestion}
            </button>
          ))}
        </div>
      </div>

      {/* Bottom Floating Pill */}
      <div className="w-full">
        <ChatInputPill
          onSendMessage={handleStartVerification}
          isLoading={loading}
          routingPref={routingPref}
          onRoutingChange={setRoutingPref}
          placeholder="Describe what you want, paste specs, or upload a picture..."
        />
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ChatInputPill, VerdictLogo } from '@verdict/ui';
import {
  createChat,
  addChatMessage,
  parseRequest,
  type RoutingPreference,
} from '@verdict/core';
import {
  MdOutlineDiamond,
  MdDirectionsRun,
  MdSpa,
  MdKeyboard,
  MdArrowForward,
} from 'react-icons/md';

const PROMPT_SUGGESTIONS = [
  {
    icon: MdOutlineDiamond,
    iconBg: 'bg-[#4285F4]/15 text-[#8AB4F8] border-[#4285F4]/20',
    title: 'Hypoallergenic gold huggie hoops',
    desc: 'Under $130, solid 14k or titanium, nickel-free',
    query:
      'Looking for daily 12mm hypoallergenic huggie hoops under $130 that will not irritate nickel-sensitive ears or turn green in the shower.',
  },
  {
    icon: MdDirectionsRun,
    iconBg: 'bg-[#34A853]/15 text-[#81C995] border-[#34A853]/20',
    title: 'Wide-toe trail sneakers',
    desc: 'Zero-drop with Vibram Megagrip outsoles',
    query:
      'Find wide-toe box zero-drop trail sneakers with Vibram Megagrip under $150.',
  },
  {
    icon: MdSpa,
    iconBg: 'bg-[#FBBC04]/15 text-[#FDD663] border-[#FBBC04]/20',
    title: 'Fragrance-free mineral SPF 50',
    desc: 'Non-nano zinc oxide for sensitive skin',
    query:
      '100% mineral non-nano zinc oxide sunscreen SPF 50 fragrance-free for acne-prone skin.',
  },
  {
    icon: MdKeyboard,
    iconBg: 'bg-[#9B72CB]/15 text-[#C58AF9] border-[#9B72CB]/20',
    title: '75% CNC mechanical keyboard',
    desc: 'Anodized aluminum with QMK/VIA firmware',
    query:
      '75% layout CNC anodized aluminum mechanical keyboard with QMK/VIA support under $180.',
  },
];

export function NewChatPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [routingPref, setRoutingPref] = useState<RoutingPreference>('auto');

  const firstName = user?.displayName ? user.displayName.split(' ')[0] : 'there';

  const handleStartVerification = async (
    prompt: string,
    image?: { base64: string; mimeType: string },
    mode: RoutingPreference = 'auto',
  ) => {
    if (!prompt.trim() && !image) return;

    if (!user) {
      // Local session if guest
      if (prompt.toLowerCase().includes('huggie')) {
        navigate('/app/chat/demo-huggie');
        return;
      }
      const localId = `chat_${Date.now()}`;
      navigate(`/app/chat/${localId}`);
      return;
    }

    setLoading(true);

    try {
      const chatId = await createChat(
        user.uid,
        prompt.slice(0, 45) || 'Product Verification',
      );

      await addChatMessage(user.uid, chatId, {
        role: 'user',
        type: 'text',
        content: prompt,
        imageUrls: image
          ? [`data:${image.mimeType};base64,${image.base64}`]
          : undefined,
      });

      const parseResult = await parseRequest(prompt, image, mode);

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

      navigate(`/app/chat/${chatId}`);
    } catch (err: any) {
      console.error('Failed to start chat:', err);
      const fallbackId = `chat_${Date.now()}`;
      navigate(`/app/chat/${fallbackId}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col justify-between h-screen overflow-hidden bg-[#131314]">
      {/* Top Header Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 bg-[#131314] select-none">
        <div className="flex items-center gap-2">
          <VerdictLogo size={20} />
          <span className="font-semibold text-sm text-[#E3E3E3] tracking-tight">
            Verdict
          </span>
        </div>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="text-xs text-[#8E918F] hover:text-[#E3E3E3] transition-colors cursor-pointer"
        >
          Landing page
        </button>
      </header>

      {/* Center Gemini Greeting & Prompt Cards */}
      <div className="w-full max-w-3xl mx-auto px-4 my-auto py-6 space-y-8 sm:space-y-10 text-center">
        {/* Gemini Aurora Greeting */}
        <div className="space-y-2.5 text-left sm:text-center">
          <h1 className="text-4xl sm:text-5xl font-medium tracking-tight">
            <span className="gradient-text">Hello, {firstName}</span>
          </h1>
          <p className="text-xl sm:text-2xl text-[#C4C7C5] font-normal">
            What are you looking to buy today?
          </p>
        </div>

        {/* Suggestion Cards 2x2 Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-left">
          {PROMPT_SUGGESTIONS.map((sug, i) => {
            const Icon = sug.icon;
            return (
              <button
                key={i}
                type="button"
                onClick={() =>
                  handleStartVerification(sug.query, undefined, routingPref)
                }
                disabled={loading}
                className="p-4 sm:p-5 rounded-2xl bg-[#1E1F20] hover:bg-[#282A2C] border border-[#282A2C] hover:border-[#3C4043] transition-all duration-200 group flex items-start justify-between gap-3 text-left shadow-sm hover:shadow-md cursor-pointer"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div
                    className={`p-2.5 rounded-xl shrink-0 mt-0.5 border ${sug.iconBg}`}
                  >
                    <Icon size={19} />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="text-sm font-medium text-[#E3E3E3] group-hover:text-white transition-colors truncate">
                      {sug.title}
                    </div>
                    <div className="text-xs text-[#8E918F] line-clamp-1">
                      {sug.desc}
                    </div>
                  </div>
                </div>

                <div className="p-1 rounded-lg text-[#8E918F] group-hover:text-[#8AB4F8] transition-colors shrink-0 mt-1 opacity-0 group-hover:opacity-100">
                  <MdArrowForward size={16} />
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Bottom Floating Pill */}
      <div className="w-full shrink-0 bg-gradient-to-t from-[#131314] via-[#131314]/95 to-transparent pt-3 pb-1 z-20">
        <ChatInputPill
          onSendMessage={handleStartVerification}
          isLoading={loading}
          routingPref={routingPref}
          onRoutingChange={setRoutingPref}
          placeholder="Describe what you want to buy, paste a link, or attach a product photo..."
        />
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import {
  ChatInputPill,
  UserMessageBubble,
  AssistantMessage,
  RequirementChipsBar,
  StatusStream,
  VerdictCard,
  ComparisonModal,
  ShimmerBlock,
} from '@verdict/ui';
import {
  subscribeChatMessages,
  addChatMessage,
  updateChat,
  parseRequest,
  discoverProducts,
  rankAndVerdict,
  type ChatMessage,
  type Requirement,
  type ProductVerdict,
  type RoutingPreference,
} from '@verdict/core';
import {
  MdChatBubbleOutline,
  MdCompareArrows,
} from 'react-icons/md';

// Exact demo messages matching the Gemini reference screenshot for demo-huggie
const DEMO_HUGGIE_MESSAGES: ChatMessage[] = [
  {
    id: 'demo-msg-1',
    role: 'user',
    type: 'text',
    content:
      'Found this style on Pinterest. Looking for daily 12mm huggie hoops under $130 that will not irritate nickel-sensitive ears or turn green in the shower.',
    imageUrls: [
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=200&auto=format&fit=crop&q=80',
    ],
    payload: {
      fileName: 'pinterest-huggie-reference.jpg',
    },
    createdAt: new Date(),
  },
  {
    id: 'demo-msg-2',
    role: 'model',
    type: 'requirements',
    content:
      'I extracted your material, skin-safety, and budget requirements from the photo and note. Edit any chip below to re-run seller verification.',
    inferenceSource: 'ON_DEVICE',
    payload: {
      customBadgeLabel: 'Gemini Nano (on-device) · 148ms',
      requirements: [
        {
          id: 'req_1',
          label: 'Material',
          value: 'Solid 14k gold or ASTM F-136 titanium (no brass)',
          category: 'material',
        },
        {
          id: 'req_2',
          label: 'Budget',
          value: 'Under $130',
          category: 'budget',
        },
        {
          id: 'req_3',
          label: 'Certifications',
          value: 'Nickel-free / hypoallergenic verified',
          category: 'certifications',
        },
        {
          id: 'req_4',
          label: 'Style',
          value: '12mm sleeper huggie hoop',
          category: 'style',
        },
        {
          id: 'req_5',
          label: 'Must-haves',
          value: 'Free returns within 30 days',
          category: 'must-haves',
        },
      ],
    },
    createdAt: new Date(),
  },
  {
    id: 'demo-msg-3',
    role: 'model',
    type: 'verdict',
    content:
      'Checked 3 sellers across 2,520 buyer reviews and material disclosures. One solid 14k option passes every check; a popular $15 listing fails due to a brass core beneath flash plating.',
    inferenceSource: 'IN_CLOUD',
    payload: {
      customBadgeLabel: 'Gemini 2.5 Flash + Search Grounding · 740ms',
      showStatusCard: true,
    },
    createdAt: new Date(),
  },
];

export function ChatPage() {
  const { id: chatId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [activeStatusStep, setActiveStatusStep] = useState<number | null>(null);
  const [routingPref, setRoutingPref] = useState<RoutingPreference>('auto');

  // Comparison State
  const [compareList, setCompareList] = useState<ProductVerdict[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Saved items tracking
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set());

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Subscribe to real messages in this chat or load demo
  useEffect(() => {
    if (chatId === 'demo-huggie') {
      setMessages(DEMO_HUGGIE_MESSAGES);
      return;
    }

    if (!user || !chatId) return;

    const unsubscribe = subscribeChatMessages(user.uid, chatId, (msgs) => {
      setMessages(msgs);
    });

    return unsubscribe;
  }, [user, chatId]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText, activeStatusStep]);

  // Chat title derived from first message, demo name, or default
  const firstUserMsg = messages.find((m) => m.role === 'user');
  const chatTitle =
    chatId === 'demo-huggie'
      ? 'Hypoallergenic 12mm gold huggie hoops'
      : firstUserMsg
      ? firstUserMsg.content.slice(0, 48)
      : 'Hypoallergenic 12mm gold huggie hoops';

  // Full Verification Execution Pipeline
  const runFullVerification = async (
    desc: string,
    reqs: Requirement[],
    mode: RoutingPreference,
  ) => {
    if (!user || !chatId) return;

    try {
      setActiveStatusStep(1);
      const discoveryResult = await discoverProducts(desc, reqs, mode);

      setActiveStatusStep(2);
      await new Promise((r) => setTimeout(r, 600));

      setActiveStatusStep(3);
      const verdictResult = await rankAndVerdict(
        discoveryResult.data.listings,
        reqs,
        mode,
      );

      setActiveStatusStep(null);

      await addChatMessage(user.uid, chatId, {
        role: 'model',
        type: 'verdict',
        content: `Checked sellers across buyer reviews and material disclosures against your requirements:`,
        payload: {
          showStatusCard: true,
          groupedVerdicts: verdictResult.data.groupedVerdicts,
          searchSuggestionsHtml: discoveryResult.data.searchSuggestionsHtml,
        },
        inferenceSource: verdictResult.inferenceSource,
        groundingMeta: discoveryResult.groundingMeta,
      });
    } catch (err: any) {
      console.error('Verification pipeline error:', err);
      setActiveStatusStep(null);
      await addChatMessage(user.uid, chatId, {
        role: 'model',
        type: 'error',
        content: `Verification encountered an issue: ${err.message || 'Please check your connection and retry.'}`,
        inferenceSource: 'IN_CLOUD',
      });
    }
  };

  // Handle user sending follow-up or initial message
  const handleSendMessage = async (
    text: string,
    image?: { base64: string; mimeType: string },
    mode: RoutingPreference = 'auto',
  ) => {
    if ((!text.trim() && !image) || loading) return;

    // Local optimistic append if guest or while awaiting Firestore
    if (!user || !chatId || chatId.startsWith('demo-')) {
      const localUserMsg: ChatMessage = {
        id: `local-${Date.now()}`,
        role: 'user',
        type: 'text',
        content: text,
        imageUrls: image ? [`data:${image.mimeType};base64,${image.base64}`] : undefined,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, localUserMsg]);
      return;
    }

    setLoading(true);
    setStreamingText('');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      await addChatMessage(user.uid, chatId, {
        role: 'user',
        type: 'text',
        content: text,
        imageUrls: image ? [`data:${image.mimeType};base64,${image.base64}`] : undefined,
      });

      setActiveStatusStep(0);
      const parseResult = await parseRequest(text, image, mode);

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

      await runFullVerification(
        parseResult.data.productDescription,
        parseResult.data.requirements,
        mode,
      );
    } catch (err: any) {
      console.error('Message failed:', err);
      if (err.name !== 'AbortError') {
        await addChatMessage(user.uid, chatId, {
          role: 'model',
          type: 'error',
          content: 'Verification request could not be completed. Please try again.',
          inferenceSource: 'IN_CLOUD',
        });
      }
    } finally {
      setLoading(false);
      setStreamingText('');
      setActiveStatusStep(null);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setLoading(false);
    setActiveStatusStep(null);
  };

  const handleUpdateRequirements = async (updatedReqs: Requirement[]) => {
    if (!user || !chatId) return;
    await updateChat(user.uid, chatId, { requirements: updatedReqs });

    const lastReqMsg = [...messages].reverse().find((m) => m.type === 'requirements');
    const desc = lastReqMsg?.content || 'Product Verification';
    setLoading(true);
    await runFullVerification(desc, updatedReqs, routingPref);
    setLoading(false);
  };

  const handleAddRequirement = async (req: Requirement) => {
    const lastReqMsg = [...messages].reverse().find((m) => m.type === 'requirements');
    const existingReqs: Requirement[] = (lastReqMsg?.payload?.requirements as Requirement[]) || [];
    const newReqs = [...existingReqs, req];

    if (!user || !chatId) return;
    await addChatMessage(user.uid, chatId, {
      role: 'model',
      type: 'requirements',
      content: 'Updated constraints:',
      payload: { requirements: newReqs },
      inferenceSource: 'ON_DEVICE',
    });
    await handleUpdateRequirements(newReqs);
  };

  const handleRemoveRequirement = async (reqId: string) => {
    const lastReqMsg = [...messages].reverse().find((m) => m.type === 'requirements');
    const existingReqs: Requirement[] = (lastReqMsg?.payload?.requirements as Requirement[]) || [];
    const newReqs = existingReqs.filter((r) => r.id !== reqId);

    if (!user || !chatId) return;
    await addChatMessage(user.uid, chatId, {
      role: 'model',
      type: 'requirements',
      content: 'Removed requirement:',
      payload: { requirements: newReqs },
      inferenceSource: 'ON_DEVICE',
    });
    await handleUpdateRequirements(newReqs);
  };

  const handleToggleCompare = (verdict: ProductVerdict) => {
    const exists = compareList.some((p) => p.listing.url === verdict.listing.url);
    if (exists) {
      setCompareList(compareList.filter((p) => p.listing.url !== verdict.listing.url));
    } else {
      const nextList = [...compareList, verdict];
      setCompareList(nextList);
      if (nextList.length >= 2) {
        setShowCompareModal(true);
      }
    }
  };

  const handleSaveToBoard = (verdict: ProductVerdict) => {
    const nextSaved = new Set(savedUrls);
    if (nextSaved.has(verdict.listing.url)) {
      nextSaved.delete(verdict.listing.url);
    } else {
      nextSaved.add(verdict.listing.url);
    }
    setSavedUrls(nextSaved);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Header Bar matching reference screenshot */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-sm font-normal text-[#E3E3E3] truncate max-w-xs sm:max-w-md">
            {chatTitle}
          </h2>
        </div>

        {/* Header Right Actions */}
        <div className="flex items-center gap-4 shrink-0">
          {compareList.length > 0 && (
            <button
              type="button"
              onClick={() => setShowCompareModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#4285F4]/15 hover:bg-[#4285F4]/25 text-[#8AB4F8] border border-[#4285F4]/30 text-xs font-medium transition-colors cursor-pointer"
            >
              <MdCompareArrows size={15} />
              <span>Compare ({compareList.length})</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => navigate('/')}
            className="text-xs text-[#8E918F] hover:text-[#E3E3E3] transition-colors cursor-pointer"
          >
            Landing page
          </button>
        </div>
      </header>

      {/* Scrollable Conversation Stream */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-8 py-6">
        <div className="mx-auto w-full max-w-[760px] space-y-6 sm:space-y-8 pb-10">
          {messages.length === 0 ? (
            <div className="text-center py-20 sm:py-28 space-y-3.5">
              <div className="w-14 h-14 rounded-2xl bg-[#1E1F20] border border-[#282A2C] flex items-center justify-center text-[#8AB4F8] mx-auto shadow-sm">
                <MdChatBubbleOutline size={26} />
              </div>
              <h3 className="text-lg font-medium text-[#E3E3E3]">Ready for product verification</h3>
              <p className="text-sm text-[#8E918F] max-w-md mx-auto leading-relaxed">
                Describe a product, paste a shopping link, or drop a photo below to audit seller claims and check reviews against your constraints.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              if (msg.role === 'user') {
                const fileName = (msg.payload?.fileName as string) || undefined;
                return (
                  <UserMessageBubble
                    key={msg.id}
                    content={msg.content}
                    imageUrls={msg.imageUrls}
                    imageFileName={fileName}
                  />
                );
              }

              // Model message
              const reqs = msg.payload?.requirements as Requirement[] | undefined;
              const suggestedQuestions = msg.payload?.suggestedQuestions as string[] | undefined;
              const groupedVerdicts = msg.payload?.groupedVerdicts as Record<string, ProductVerdict[]> | undefined;
              const showStatusCard = Boolean(msg.payload?.showStatusCard);
              const customBadgeLabel = msg.payload?.customBadgeLabel as string | undefined;
              const latencyMs = msg.payload?.latencyMs as number | undefined;

              return (
                <AssistantMessage
                  key={msg.id}
                  content={msg.content}
                  inferenceSource={msg.inferenceSource}
                  latencyMs={latencyMs}
                  customBadgeLabel={customBadgeLabel}
                  groundingMeta={msg.groundingMeta}
                  suggestionChips={suggestedQuestions}
                  onSelectSuggestion={(sug) => handleSendMessage(sug, undefined, routingPref)}
                  onRetry={() => handleSendMessage('Re-verify this product with stricter criteria', undefined, routingPref)}
                >
                  {/* Requirements chip bar */}
                  {reqs && reqs.length > 0 && (
                    <RequirementChipsBar
                      requirements={reqs}
                      onAddRequirement={handleAddRequirement}
                      onRemoveRequirement={handleRemoveRequirement}
                      editable={true}
                    />
                  )}

                  {/* 4-step Verification checklist card */}
                  {showStatusCard && (
                    <StatusStream isCompleted={true} />
                  )}

                  {/* Grouped Verdict Cards per seller */}
                  {groupedVerdicts && Object.keys(groupedVerdicts).length > 0 && (
                    <div className="space-y-6 pt-3">
                      {Object.entries(groupedVerdicts).map(([domain, items]) => (
                        <div key={domain} className="space-y-3.5">
                          <div className="flex items-center justify-between px-1">
                            <span className="text-xs font-semibold text-[#8E918F] uppercase tracking-wider">
                              Top Verified at {domain} ({items.length})
                            </span>
                          </div>

                          <div className="space-y-3.5">
                            {items.map((v, idx) => (
                              <VerdictCard
                                key={`${v.listing.url}-${idx}`}
                                verdict={v}
                                onSaveToBoard={handleSaveToBoard}
                                onCompare={handleToggleCompare}
                                isSaved={savedUrls.has(v.listing.url)}
                                isCompared={compareList.some((p) => p.listing.url === v.listing.url)}
                              />
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </AssistantMessage>
              );
            })
          )}

          {/* Active Live Status Step Stream */}
          {activeStatusStep !== null && (
            <div className="w-full">
              <StatusStream currentStepIndex={activeStatusStep} />
            </div>
          )}

          {/* Active Streaming Response */}
          {streamingText && (
            <AssistantMessage
              content={streamingText}
              isStreaming={true}
            />
          )}

          {loading && !streamingText && activeStatusStep === null && (
            <div className="w-full py-3">
              <ShimmerBlock lines={3} />
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Comparison Modal */}
      {showCompareModal && (
        <ComparisonModal
          products={compareList}
          onClose={() => setShowCompareModal(false)}
          onRemoveFromCompare={(idx) => {
            const next = [...compareList];
            next.splice(idx, 1);
            setCompareList(next);
            if (next.length === 0) setShowCompareModal(false);
          }}
        />
      )}

      {/* Floating Bottom Input Pill matching reference screenshot */}
      <div className="w-full shrink-0 bg-gradient-to-t from-[#131314] via-[#131314]/95 to-transparent pt-3 pb-1 z-20">
        <ChatInputPill
          onSendMessage={handleSendMessage}
          onStop={handleStop}
          isLoading={loading}
          routingPref={routingPref}
          onRoutingChange={setRoutingPref}
          placeholder="Describe what you want to buy, paste a link, or attach a product photo..."
        />
      </div>
    </div>
  );
}

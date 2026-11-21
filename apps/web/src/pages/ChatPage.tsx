import React, { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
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
  streamGeneralAssistantResponse,
  type ChatMessage,
  type Requirement,
  type ProductVerdict,
  type RoutingPreference,
} from '@verdict/core';

export function ChatPage() {
  const { id: chatId } = useParams<{ id: string }>();
  const { user } = useAuth();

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

  // Subscribe to messages in this chat
  useEffect(() => {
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

  // Full Verification Execution Pipeline
  const runFullVerification = async (
    desc: string,
    reqs: Requirement[],
    mode: RoutingPreference,
  ) => {
    if (!user || !chatId) return;

    try {
      // Step 1: Discover products via Two-Step Grounded Search
      setActiveStatusStep(1);
      const discoveryResult = await discoverProducts(desc, reqs, mode);

      // Step 2 & 3: Claims check, trust scores, and verdict adjudication
      setActiveStatusStep(2);
      // Small pause for realistic verification step progress
      await new Promise((r) => setTimeout(r, 600));

      setActiveStatusStep(3);
      const verdictResult = await rankAndVerdict(
        discoveryResult.data.listings,
        reqs,
        mode,
      );

      setActiveStatusStep(null);

      // Step 4: Persist Verdicts to Firestore
      await addChatMessage(user.uid, chatId, {
        role: 'model',
        type: 'verdict',
        content: `Here is the verdict across verified sellers matching your requirements:`,
        payload: {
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
    if (!user || !chatId || loading) return;

    setLoading(true);
    setStreamingText('');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      // 1. Add user message to Firestore
      await addChatMessage(user.uid, chatId, {
        role: 'user',
        type: 'text',
        content: text,
        imageUrls: image ? [`data:${image.mimeType};base64,${image.base64}`] : undefined,
      });

      // 2. Parse request into requirements
      setActiveStatusStep(0);
      const parseResult = await parseRequest(text, image, mode);

      // Save requirement message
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

      // 3. Launch full discovery & verification pipeline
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

  // Requirement chips re-adjudication
  const handleUpdateRequirements = async (updatedReqs: Requirement[]) => {
    if (!user || !chatId) return;
    await updateChat(user.uid, chatId, { requirements: updatedReqs });

    // Re-run verification with updated requirements!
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

  // Comparison Handlers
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
    // Optimistic toggle
    const nextSaved = new Set(savedUrls);
    if (nextSaved.has(verdict.listing.url)) {
      nextSaved.delete(verdict.listing.url);
    } else {
      nextSaved.add(verdict.listing.url);
    }
    setSavedUrls(nextSaved);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden">
      {/* Scrollable Conversation Stream */}
      <div className="flex-1 overflow-y-auto px-4 py-6">
        <div className="w-full max-w-[760px] mx-auto space-y-5">
          {messages.map((msg) => {
            if (msg.role === 'user') {
              return (
                <UserMessageBubble
                  key={msg.id}
                  content={msg.content}
                  imageUrls={msg.imageUrls}
                />
              );
            }

            // Model message
            const reqs = msg.payload?.requirements as Requirement[] | undefined;
            const suggestedQuestions = msg.payload?.suggestedQuestions as string[] | undefined;
            const groupedVerdicts = msg.payload?.groupedVerdicts as Record<string, ProductVerdict[]> | undefined;

            return (
              <AssistantMessage
                key={msg.id}
                content={msg.content}
                inferenceSource={msg.inferenceSource}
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

                {/* Grouped Verdict Cards per seller (max 5 per seller) */}
                {groupedVerdicts && Object.keys(groupedVerdicts).length > 0 && (
                  <div className="space-y-6 pt-2">
                    {Object.entries(groupedVerdicts).map(([domain, items]) => (
                      <div key={domain} className="space-y-3">
                        <div className="flex items-center justify-between px-1">
                          <span className="text-xs font-bold text-[var(--v-text-muted)] uppercase tracking-wider">
                            Top Verified at {domain} ({items.length})
                          </span>
                        </div>

                        <div className="space-y-3">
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
          })}

          {/* Active Live Status Step Stream */}
          {activeStatusStep !== null && (
            <div className="w-full pl-11">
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
            <div className="w-full pl-11 py-2">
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

      {/* Floating Bottom Input Pill */}
      <div className="w-full shrink-0">
        <ChatInputPill
          onSendMessage={handleSendMessage}
          onStop={handleStop}
          isLoading={loading}
          routingPref={routingPref}
          onRoutingChange={setRoutingPref}
          placeholder="Ask a question, paste a link, or refine requirements..."
        />
      </div>
    </div>
  );
}

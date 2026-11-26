import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import {
  ChatInputPill,
  UserMessageBubble,
  AssistantMessage,
  RequirementChipsBar,
  StatusStream,
  VerdictCard,
  ComparisonModal,
  SaveToBoardModal,
  ShimmerBlock,
} from '@verdict/ui';
import {
  subscribeChatMessages,
  addChatMessage,
  updateChat,
  ensureChatExists,
  parseRequest,
  discoverProducts,
  summarizeReviewsForListings,
  rankAndVerdict,
  isConversationalQuery,
  streamGeneralAssistantResponse,
  getLocalChatMessages,
  saveLocalChatMessage,
  saveLocalChat,
  getCloudModelName,
  subscribeUserBoards,
  getLocalBoards,
  getLocalBoardItems,
  saveItemToBoard,
  saveItemToLocalBoard,
  createBoard,
  createLocalBoard,
  safeParseDate,
  type Board,
  type ChatMessage,
  type Requirement,
  type ProductVerdict,
  type RoutingPreference,
} from '@verdict/core';
import {
  MdChatBubbleOutline,
  MdCompareArrows,
} from 'react-icons/md';

function mergeAndDedupeMessages(
  localMsgs: ChatMessage[],
  prevMsgs: ChatMessage[],
  remoteMsgs: ChatMessage[],
): ChatMessage[] {
  const byId = new Map<string, ChatMessage>();
  for (const m of localMsgs) byId.set(m.id, m);
  for (const m of prevMsgs) byId.set(m.id, m);

  for (const m of remoteMsgs) {
    const mTime = safeParseDate(m.createdAt).getTime();
    const mImg = m.imageUrls?.[0] || '';
    for (const [existingId, existing] of byId.entries()) {
      if (existingId === m.id) continue;
      const sameCore =
        existing.role === m.role &&
        existing.type === m.type &&
        existing.content === m.content &&
        (existing.imageUrls?.[0] || '') === mImg;
      if (!sameCore) continue;

      const isOptimisticLocalId =
        existingId.startsWith('user-') || existingId.startsWith('msg-');
      const existingTime = safeParseDate(existing.createdAt).getTime();
      const closeInTime =
        !Number.isNaN(mTime) &&
        !Number.isNaN(existingTime) &&
        Math.abs(mTime - existingTime) < 120_000;

      if (isOptimisticLocalId || closeInTime) {
        byId.delete(existingId);
      }
    }
    byId.set(m.id, m);
  }

  return Array.from(byId.values()).sort(
    (a, b) => safeParseDate(a.createdAt).getTime() - safeParseDate(b.createdAt).getTime(),
  );
}

export function ChatPage() {
  const { id: chatId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [activeStatusStep, setActiveStatusStep] = useState<number | null>(null);
  const [routingPref, setRoutingPref] = useState<RoutingPreference>('auto');
  const [productDesc, setProductDesc] = useState<string>('Product Verification');

  // Comparison State
  const [compareList, setCompareList] = useState<ProductVerdict[]>([]);
  const [showCompareModal, setShowCompareModal] = useState(false);

  // Saved items tracking & boards
  const [savedUrls, setSavedUrls] = useState<Set<string>>(new Set());
  const [boards, setBoards] = useState<Board[]>([]);
  const [activeSaveVerdict, setActiveSaveVerdict] = useState<ProductVerdict | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const processedInitialKeysRef = useRef<Set<string>>(new Set());
  const inFlightRef = useRef(false);
  const lastImageRef = useRef<{ base64: string; mimeType: string } | undefined>(undefined);
  const prevChatIdRef = useRef<string | undefined>(chatId);

  // Subscribe to user/local boards
  useEffect(() => {
    if (!user) {
      const initialBoards = getLocalBoards();
      setBoards(initialBoards);
      const initialUrls = new Set<string>();
      for (const b of initialBoards) {
        for (const it of getLocalBoardItems(b.id)) {
          initialUrls.add(it.url);
        }
      }
      if (initialUrls.size > 0) {
        setSavedUrls((prev) => new Set([...prev, ...initialUrls]));
      }

      const handleBoardsUpdate = () => {
        const updated = getLocalBoards();
        setBoards(updated);
        const urls = new Set<string>();
        for (const b of updated) {
          for (const it of getLocalBoardItems(b.id)) {
            urls.add(it.url);
          }
        }
        setSavedUrls((prev) => new Set([...prev, ...urls]));
      };
      window.addEventListener('verdict_boards_updated', handleBoardsUpdate);
      return () => {
        window.removeEventListener('verdict_boards_updated', handleBoardsUpdate);
      };
    }

    const unsubscribe = subscribeUserBoards(user.uid, (bList) => {
      setBoards(bList);
    });
    return unsubscribe;
  }, [user]);

  const formatBadgeLabel = (source: 'ON_DEVICE' | 'IN_CLOUD', withSearch = false) => {
    if (source === 'ON_DEVICE') return 'Gemini Nano (on-device)';
    const model = getCloudModelName();
    const label = model === 'gemini-3.8-flash' ? 'Gemini 3.8 Flash' : model;
    return withSearch ? `${label} + Search Grounding` : label;
  };

  // Reset transient per-chat state when switching between chats
  useEffect(() => {
    if (prevChatIdRef.current !== chatId) {
      prevChatIdRef.current = chatId;
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
      inFlightRef.current = false;
      setLoading(false);
      setStreamingText('');
      setActiveStatusStep(null);
      setCompareList([]);
      setShowCompareModal(false);
      setSavedUrls(new Set());
      setProductDesc('Product Verification');
      lastImageRef.current = undefined;
    }
  }, [chatId]);

  // Load real messages from local storage + Firestore without ever wiping optimistic/in-flight messages
  useEffect(() => {
    if (!chatId) return;

    const localMsgs = getLocalChatMessages(chatId);
    if (localMsgs.length > 0) {
      setMessages(localMsgs);
    } else if (!inFlightRef.current) {
      setMessages([]);
    }

    if (!user) return;

    const unsubscribe = subscribeChatMessages(user.uid, chatId, (remoteMsgs) => {
      if (remoteMsgs.length === 0) return;
      const latestLocal = getLocalChatMessages(chatId);
      setMessages((prev) => mergeAndDedupeMessages(latestLocal, prev, remoteMsgs));
    });

    return unsubscribe;
  }, [user, chatId]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingText, activeStatusStep]);

  // Helper to append assistant messages to state & Firestore
  const appendAssistantMessage = async (msg: Omit<ChatMessage, 'id' | 'createdAt'>) => {
    const fullMsg: ChatMessage = {
      ...msg,
      id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      createdAt: new Date(),
    };

    setMessages((prev) => (prev.some((m) => m.id === fullMsg.id) ? prev : [...prev, fullMsg]));

    if (chatId) {
      saveLocalChatMessage(chatId, fullMsg);
    }

    if (user && chatId) {
      try {
        await ensureChatExists(user.uid, chatId);
        await addChatMessage(user.uid, chatId, { ...msg, id: fullMsg.id });
      } catch (e) {
        console.warn('Failed to persist assistant message to Firestore:', e);
      }
    }
  };

  // Full 4-Step Live Verification Execution Pipeline:
  // 1. Discover real matching products via Google Search Grounding (+ URL Context / Vision)
  // 2. Research real product page, Reddit (without API key), and social media reviews
  // 3. Evaluate constraints & issue Buy / Maybe / Skip verdicts
  const runFullVerification = async (
    desc: string,
    reqs: Requirement[],
    mode: RoutingPreference,
    imageInput?: { base64: string; mimeType: string },
  ) => {
    try {
      setActiveStatusStep(1);
      const discoveryResult = await discoverProducts(desc, reqs, mode, imageInput);

      setActiveStatusStep(2);
      let reviewsByUrl: Record<string, any> = {};
      let reviewChunks: Array<{ web?: { uri: string; title: string } }> = [];
      try {
        const reviewResult = await summarizeReviewsForListings(
          discoveryResult.data.listings,
          mode,
        );
        reviewsByUrl = reviewResult.data;
        reviewChunks = reviewResult.groundingMeta?.groundingChunks || [];
      } catch (reviewErr) {
        console.warn('Live review search warning:', reviewErr);
      }

      setActiveStatusStep(3);
      const verdictResult = await rankAndVerdict(
        discoveryResult.data.listings,
        reqs,
        mode,
        reviewsByUrl,
      );

      setActiveStatusStep(null);

      const listingCount = discoveryResult.data.listings.length;
      const allVerdicts = Object.values(verdictResult.data.groupedVerdicts).flat();
      const topPick = allVerdicts.find((v) => v.verdict === 'Buy') || allVerdicts[0];
      const skipPick = allVerdicts.find((v) => v.verdict === 'Skip');

      const formatPrice = (p: number, curr?: string) => {
        if (!p || p <= 0) return 'see listing';
        return curr === 'INR' ? `₹${p.toLocaleString('en-IN')}` : `$${p.toFixed(2)}`;
      };

      const budgetReq = reqs.find(
        (r) => r.category === 'budget' || r.label.toLowerCase().includes('budget'),
      );
      let budgetText = '';
      if (budgetReq && topPick) {
        const topPriceStr = formatPrice(topPick.listing.price, topPick.listing.currency);
        budgetText = `\n\n💰 **Budget Check (${budgetReq.value})**: ${
          topPick.overBudget
            ? `Closest verified match is ${topPriceStr} from **${topPick.listing.seller}**, which exceeds your stated cap.`
            : `Top verified match from **${topPick.listing.seller}** (${topPriceStr}) aligns with your budget.`
        }${
          skipPick
            ? ` Watch out for **${skipPick.listing.title}** (${skipPick.rationale}).`
            : ''
        }`;
      }

      const mergedChunks = [
        ...(discoveryResult.groundingMeta?.groundingChunks || []),
        ...reviewChunks,
      ].filter(
        (chunk, index, self) =>
          chunk?.web?.uri &&
          self.findIndex((c) => c.web?.uri === chunk.web?.uri) === index,
      );

      let dynamicResponse = `Found and audited ${listingCount} live product listings for **${desc}**:`;
      if (topPick) {
        const topListing = topPick.listing;
        const formattedPrice = formatPrice(topListing.price, topListing.currency);
        const redditRev = topPick.reviewSummary.socialReviews?.find(
          (r) => r.platform === 'reddit',
        );

        dynamicResponse = `Audited ${listingCount} live products matching **${desc}** against your constraints, seller pages, and community discussions.

🔍 **Top Match**: **${topListing.title}** on **${topListing.seller}** (${formattedPrice}) — Verdict: **${topPick.verdict}** (Trust score: **${topPick.trustScore.score}/100**).

📱 **Reviews & Reddit Check**: ${
          redditRev
            ? `Found Reddit feedback in **${redditRev.communitySource}**: "${redditRev.communityQuote}"`
            : topPick.reviewSummary.topPros.length > 0
            ? `Top strengths reported across verified buyer/web reviews: ${topPick.reviewSummary.topPros.slice(0, 2).join('; ')}.`
            : 'Verified specifications from live search results; review sample size on third-party forums was limited.'
        }${budgetText}

Click any product title or **View Real Product** link below to open the verified page:`;
      }

      await appendAssistantMessage({
        role: 'model',
        type: 'verdict',
        content: dynamicResponse,
        payload: {
          showStatusCard: true,
          groupedVerdicts: verdictResult.data.groupedVerdicts,
          searchSuggestionsHtml: discoveryResult.data.searchSuggestionsHtml,
          customBadgeLabel: formatBadgeLabel(verdictResult.inferenceSource || 'IN_CLOUD', true),
        },
        inferenceSource: verdictResult.inferenceSource || 'IN_CLOUD',
        groundingMeta: {
          ...discoveryResult.groundingMeta,
          groundingChunks: mergedChunks,
        },
      });
    } catch (err: any) {
      console.error('Verification pipeline error:', err);
      setActiveStatusStep(null);
      await appendAssistantMessage({
        role: 'model',
        type: 'error',
        content: `Could not complete live product verification:\n${err.message || 'Please check your connection and Firebase AI Logic setup.'}`,
        inferenceSource: 'IN_CLOUD',
      });
    }
  };

  const executeAssistantPipeline = async (
    effectiveText: string,
    image: { base64: string; mimeType: string } | undefined,
    mode: RoutingPreference,
    controller: AbortController,
  ) => {
    // Conversational/educational queries (only when no image & no shopping intent)
    if (isConversationalQuery(effectiveText) && !image) {
      try {
        setStreamingText('');
        const res = await streamGeneralAssistantResponse(
          effectiveText,
          'You are Verdict, an expert AI shopping and product verification assistant. Provide a helpful, clear, and concise answer with objective evidence on materials, skin-safety, or shopping advice.',
          mode,
          (chunk) => setStreamingText(chunk),
          controller.signal,
        );

        setStreamingText('');
        await appendAssistantMessage({
          role: 'model',
          type: 'text',
          content: res.fullText,
          inferenceSource: res.inferenceSource || 'IN_CLOUD',
          payload: {
            customBadgeLabel: formatBadgeLabel(res.inferenceSource || 'IN_CLOUD', false),
          },
        });
      } catch (err: any) {
        if (err.name !== 'AbortError') {
          setStreamingText('');
          await appendAssistantMessage({
            role: 'model',
            type: 'error',
            content: `AI response could not be generated:\n${err.message || 'Please check Firebase AI Logic setup.'}`,
            inferenceSource: 'IN_CLOUD',
          });
        }
      } finally {
        inFlightRef.current = false;
        setLoading(false);
        setStreamingText('');
        abortControllerRef.current = null;
      }
      return;
    }

    // Live 4-step Product Verification Pipeline
    try {
      setActiveStatusStep(0);
      const parseResult = await parseRequest(effectiveText, image, mode);
      setProductDesc(parseResult.data.productDescription);

      if (user && chatId) {
        updateChat(user.uid, chatId, {
          title: parseResult.data.productDescription.slice(0, 48),
          requirements: parseResult.data.requirements,
        }).catch(() => {});
      }

      const hasUrl =
        effectiveText.includes('http://') ||
        effectiveText.includes('https://') ||
        effectiveText.includes('www.');
      const contentNotice = hasUrl
        ? `Auditing ${parseResult.data.productDescription}. Extracted product & constraint details below:`
        : `Analyzed constraints for ${parseResult.data.productDescription}. Edit any constraint chip below to re-search:`;

      await appendAssistantMessage({
        role: 'model',
        type: 'requirements',
        content: contentNotice,
        payload: {
          productDescription: parseResult.data.productDescription,
          requirements: parseResult.data.requirements,
          needsClarification: parseResult.data.needsClarification,
          suggestedQuestions: parseResult.data.suggestedQuestions,
          customBadgeLabel: formatBadgeLabel(parseResult.inferenceSource || 'IN_CLOUD', false),
        },
        inferenceSource: parseResult.inferenceSource || 'IN_CLOUD',
      });

      if (parseResult.data.needsClarification && parseResult.data.suggestedQuestions?.length) {
        setActiveStatusStep(null);
      } else {
        await runFullVerification(
          parseResult.data.productDescription,
          parseResult.data.requirements,
          mode,
          image,
        );
      }
    } catch (err: any) {
      console.error('Message failed:', err);
      if (err.name !== 'AbortError') {
        await appendAssistantMessage({
          role: 'model',
          type: 'error',
          content: `Request analysis failed:\n${err.message || 'Please check your connection and Firebase AI Logic configuration.'}`,
          inferenceSource: 'IN_CLOUD',
        });
      }
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setStreamingText('');
      setActiveStatusStep(null);
      abortControllerRef.current = null;
    }
  };

  // Handle user sending follow-up or initial message
  const handleSendMessage = async (
    text: string,
    image?: { base64: string; mimeType: string },
    mode: RoutingPreference = 'auto',
  ) => {
    if ((!text.trim() && !image) || inFlightRef.current) return;

    const effectiveText =
      text.trim() || 'Identify the product in this photo and find real matching products with reviews.';
    lastImageRef.current = image;

    inFlightRef.current = true;
    setLoading(true);
    setStreamingText('');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    const userMsgId = `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      role: 'user',
      type: 'text',
      content: effectiveText,
      imageUrls: image ? [`data:${image.mimeType};base64,${image.base64}`] : undefined,
      createdAt: new Date(),
    };
    setMessages((prev) => (prev.some((m) => m.id === userMsg.id) ? prev : [...prev, userMsg]));

    if (chatId) {
      saveLocalChatMessage(chatId, userMsg);
      saveLocalChat({
        id: chatId,
        title: effectiveText.slice(0, 42) || 'Product Verification',
        requirements: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    if (user && chatId) {
      try {
        await ensureChatExists(user.uid, chatId, effectiveText.slice(0, 42) || 'Product Verification');
        await addChatMessage(user.uid, chatId, {
          id: userMsgId,
          role: 'user',
          type: 'text',
          content: effectiveText,
          imageUrls: image ? [`data:${image.mimeType};base64,${image.base64}`] : undefined,
        });
      } catch (e) {
        console.warn('Failed to persist user message:', e);
      }
    }

    await executeAssistantPipeline(effectiveText, image, mode, controller);
  };

  // Retry the last user prompt without duplicating the user's input bubble
  const handleRetryLastPrompt = async (userText: string) => {
    if (!userText.trim() || inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);
    setStreamingText('');
    const controller = new AbortController();
    abortControllerRef.current = controller;

    await executeAssistantPipeline(userText.trim(), lastImageRef.current, routingPref, controller);
  };

  // Auto-run initial prompt if passed via navigation state (StrictMode & reload safe)
  useEffect(() => {
    const state = location.state as {
      initialPrompt?: string;
      initialImage?: { base64: string; mimeType: string };
      initialMode?: RoutingPreference;
    } | null;
    const initialPrompt = state?.initialPrompt;
    const initialImage = state?.initialImage;
    if (!initialPrompt && !initialImage) return;

    const dedupeKey = `${chatId || 'new'}::${initialPrompt || ''}::${Boolean(initialImage)}`;
    const sessionKey = chatId ? `verdict_init_consumed_${chatId}` : null;

    // Clear router state so browser reloads or back navigation do not re-trigger the prompt
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });

    if (processedInitialKeysRef.current.has(dedupeKey)) return;
    if (
      sessionKey &&
      typeof sessionStorage !== 'undefined' &&
      sessionStorage.getItem(sessionKey) === dedupeKey
    ) {
      return;
    }

    if (chatId) {
      const existingLocal = getLocalChatMessages(chatId);
      const expectedText =
        (initialPrompt || '').trim() ||
        'Identify the product in this photo and find real matching products with reviews.';
      if (existingLocal.some((m) => m.role === 'user' && m.content === expectedText)) {
        processedInitialKeysRef.current.add(dedupeKey);
        if (sessionKey && typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem(sessionKey, dedupeKey);
        }
        return;
      }
    }

    processedInitialKeysRef.current.add(dedupeKey);
    if (sessionKey && typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(sessionKey, dedupeKey);
    }

    handleSendMessage(
      initialPrompt || '',
      initialImage,
      state?.initialMode || 'auto',
    );
  }, [chatId, location.state]);

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    inFlightRef.current = false;
    setLoading(false);
    setActiveStatusStep(null);
  };

  const handleUpdateRequirements = async (updatedReqs: Requirement[]) => {
    if (user && chatId) {
      updateChat(user.uid, chatId, { requirements: updatedReqs }).catch(() => {});
    }

    const lastReqMsg = [...messages].reverse().find((m) => m.type === 'requirements');
    const desc =
      (lastReqMsg?.payload?.productDescription as string) ||
      productDesc ||
      'Product Verification';
    inFlightRef.current = true;
    setLoading(true);
    try {
      await runFullVerification(desc, updatedReqs, routingPref, lastImageRef.current);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
    }
  };

  const handleAddRequirement = async (req: Requirement) => {
    const lastReqMsg = [...messages].reverse().find((m) => m.type === 'requirements');
    const existingReqs: Requirement[] = (lastReqMsg?.payload?.requirements as Requirement[]) || [];
    const newReqs = [...existingReqs, req];

    await appendAssistantMessage({
      role: 'model',
      type: 'requirements',
      content: 'Updated constraints:',
      payload: {
        productDescription: (lastReqMsg?.payload?.productDescription as string) || productDesc,
        requirements: newReqs,
        customBadgeLabel: formatBadgeLabel('ON_DEVICE', false),
      },
      inferenceSource: 'ON_DEVICE',
    });
    await handleUpdateRequirements(newReqs);
  };

  const handleRemoveRequirement = async (reqId: string) => {
    const lastReqMsg = [...messages].reverse().find((m) => m.type === 'requirements');
    const existingReqs: Requirement[] = (lastReqMsg?.payload?.requirements as Requirement[]) || [];
    const newReqs = existingReqs.filter((r) => r.id !== reqId);

    await appendAssistantMessage({
      role: 'model',
      type: 'requirements',
      content: 'Removed requirement:',
      payload: {
        productDescription: (lastReqMsg?.payload?.productDescription as string) || productDesc,
        requirements: newReqs,
        customBadgeLabel: formatBadgeLabel('ON_DEVICE', false),
      },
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
    setActiveSaveVerdict(verdict);
  };

  const handleConfirmSaveToBoard = async (boardId: string) => {
    if (!activeSaveVerdict) return;
    const v = activeSaveVerdict;
    if (user) {
      await saveItemToBoard(user.uid, boardId, v);
    } else {
      saveItemToLocalBoard(boardId, v);
    }
    setSavedUrls((prev) => new Set(prev).add(v.listing.url));
  };

  const handleCreateBoardForSave = async (name: string): Promise<string> => {
    if (user) {
      return await createBoard(user.uid, name);
    } else {
      return createLocalBoard(name);
    }
  };

  const firstUserMsg = messages.find((m) => m.role === 'user');
  const chatTitle = firstUserMsg
    ? firstUserMsg.content.slice(0, 48)
    : 'Product Verification';

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      <header className="h-16 min-h-16 border-b border-[#444746]/40 px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314]/95 z-10">
        <div className="flex items-center gap-3 min-w-0">
          <h2 className="text-sm font-normal text-[#E3E3E3] truncate max-w-xs sm:max-w-md">
            {chatTitle}
          </h2>
        </div>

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
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto w-full max-w-3xl space-y-6 pb-10 sm:space-y-8">
          {messages.length === 0 && !loading && activeStatusStep === null ? (
            <div className="text-center py-20 sm:py-28 space-y-3.5">
              <div className="w-14 h-14 rounded-2xl bg-[#1E1F20] border border-[#282A2C] flex items-center justify-center text-[#8AB4F8] mx-auto shadow-sm">
                <MdChatBubbleOutline size={26} />
              </div>
              <h3 className="text-lg font-medium text-[#E3E3E3]">Ready for product verification</h3>
              <p className="text-sm text-[#8E918F] max-w-md mx-auto leading-relaxed">
                Describe a product with your constraints (budget, material, size), paste a link, or upload a photo to search live listings and Reddit/web reviews.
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
                  onRetry={() => {
                    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
                    if (lastUser) {
                      handleRetryLastPrompt(lastUser.content);
                    }
                  }}
                >
                  {reqs && reqs.length > 0 && (
                    <RequirementChipsBar
                      requirements={reqs}
                      onAddRequirement={handleAddRequirement}
                      onRemoveRequirement={handleRemoveRequirement}
                      editable={true}
                    />
                  )}

                  {showStatusCard && <StatusStream isCompleted={true} />}

                  {groupedVerdicts && Object.keys(groupedVerdicts).length > 0 && (
                    <div className="space-y-6 pt-3">
                      {Object.entries(groupedVerdicts).map(([domain, items]) => (
                        <div key={domain} className="space-y-3.5">
                          <div className="flex items-center justify-between px-1">
                            <span className="text-xs font-semibold text-[#8E918F] uppercase tracking-wider">
                              Verified at {domain} ({items.length})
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

          {activeStatusStep !== null && (
            <div className="w-full">
              <StatusStream currentStepIndex={activeStatusStep} />
            </div>
          )}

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

      {activeSaveVerdict && (
        <SaveToBoardModal
          verdict={activeSaveVerdict}
          boards={boards}
          onSaveToBoard={handleConfirmSaveToBoard}
          onCreateBoard={handleCreateBoardForSave}
          onClose={() => setActiveSaveVerdict(null)}
        />
      )}

      <div className="w-full shrink-0 bg-gradient-to-t from-[#131314] via-[#131314]/95 to-transparent pt-3 pb-1 z-20">
        <ChatInputPill
          onSendMessage={handleSendMessage}
          onStop={handleStop}
          isLoading={loading}
          routingPref={routingPref}
          onRoutingChange={setRoutingPref}
          placeholder="Describe what you want to buy, add budget/material constraints, paste a link, or attach a photo..."
        />
      </div>
    </div>
  );
}

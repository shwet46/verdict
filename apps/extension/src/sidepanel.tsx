import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom/client';
import {
  VerdictLogo,
  ChatInputPill,
  UserMessageBubble,
  AssistantMessage,
  VerdictCard,
  StatusStream,
  RequirementChipsBar,
} from '@verdict/ui';
import {
  parseRequest,
  discoverProducts,
  summarizeReviewsForListings,
  rankAndVerdict,
  type ChatMessage,
  type ProductVerdict,
  type Requirement,
  type RoutingPreference,
} from '@verdict/core';
import {
  MdCheckCircle,
  MdImage,
  MdWifiOff,
  MdOpenInNew,
} from 'react-icons/md';

function SidePanelApp() {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeStep, setActiveStep] = useState<number | null>(null);
  const [activePageProduct, setActivePageProduct] = useState<any>(null);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [routingPref, setRoutingPref] = useState<RoutingPreference>('auto');
  const hasCheckedPendingRef = useRef(false);
  const inFlightRef = useRef(false);

  // Monitor network status
  useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Check for active product or pending image search on mount
  useEffect(() => {
    if (hasCheckedPendingRef.current) return;
    hasCheckedPendingRef.current = true;

    // 1. Check storage for pending image search or active page product
    chrome.storage?.local?.get(['pendingImageSearch', 'activePageProduct'], (data) => {
      if (data.pendingImageSearch) {
        const { imageUrl } = data.pendingImageSearch;
        // Clear storage
        chrome.storage.local.remove(['pendingImageSearch']);
        handleStartVerification(`Find matching products for this image: ${imageUrl}`);
      }

      if (data.activePageProduct) {
        setActivePageProduct(data.activePageProduct);
        chrome.storage.local.remove(['activePageProduct']);
      }
    });

    // 2. Query active tab for product data
    chrome.tabs?.query({ active: true, currentWindow: true }, (tabs) => {
      const activeTab = tabs[0];
      if (activeTab?.id && activeTab.url && !activeTab.url.startsWith('chrome://')) {
        chrome.tabs.sendMessage(activeTab.id, { action: 'GET_PAGE_PRODUCT' }, (res) => {
          if (chrome.runtime.lastError) return;
          if (res?.product) {
            setActivePageProduct(res.product);
          }
        });
      }
    });
  }, []);

  const handleStartVerification = async (
    prompt: string,
    image?: { base64: string; mimeType: string },
    mode: RoutingPreference = 'auto',
  ) => {
    if ((!prompt.trim() && !image) || loading || inFlightRef.current) return;
    inFlightRef.current = true;
    setLoading(true);

    const userMsg: ChatMessage = {
      id: `usr_${Date.now()}`,
      role: 'user',
      type: 'text',
      content: prompt,
      imageUrls: image ? [`data:${image.mimeType};base64,${image.base64}`] : undefined,
      createdAt: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      // Step 0: Parse requirements
      setActiveStep(0);
      const parseRes = await parseRequest(prompt, image, mode);

      const reqMsg: ChatMessage = {
        id: `req_${Date.now()}`,
        role: 'model',
        type: 'requirements',
        content: parseRes.data.productDescription,
        payload: { requirements: parseRes.data.requirements },
        inferenceSource: parseRes.inferenceSource,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, reqMsg]);

      // Step 1: Discover real products
      setActiveStep(1);
      const discoveryRes = await discoverProducts(
        parseRes.data.productDescription,
        parseRes.data.requirements,
        mode,
        image,
      );

      // Step 2: Fetch real product page, Reddit & social reviews
      setActiveStep(2);
      let reviewsByUrl: Record<string, any> = {};
      try {
        const revRes = await summarizeReviewsForListings(discoveryRes.data.listings, mode);
        reviewsByUrl = revRes.data;
      } catch (e) {
        console.warn('Extension review search warning:', e);
      }

      // Step 3: Verdict adjudication
      setActiveStep(3);
      const verdictRes = await rankAndVerdict(
        discoveryRes.data.listings,
        parseRes.data.requirements,
        mode,
        reviewsByUrl,
      );

      setActiveStep(null);

      const vMsg: ChatMessage = {
        id: `v_${Date.now()}`,
        role: 'model',
        type: 'verdict',
        content: 'Verification complete. Here are top verified options:',
        payload: { groupedVerdicts: verdictRes.data.groupedVerdicts },
        inferenceSource: verdictRes.inferenceSource,
        groundingMeta: discoveryRes.groundingMeta,
        createdAt: new Date(),
      };
      setMessages((prev) => [...prev, vMsg]);
    } catch (err: any) {
      console.error('Side panel verification error:', err);
      setActiveStep(null);
      setMessages((prev) => [
        ...prev,
        {
          id: `err_${Date.now()}`,
          role: 'model',
          type: 'error',
          content: `Verification encountered an error: ${err.message || 'Please check your connection.'}`,
          inferenceSource: 'IN_CLOUD',
          createdAt: new Date(),
        },
      ]);
    } finally {
      inFlightRef.current = false;
      setLoading(false);
      setActiveStep(null);
    }
  };

  const handleCheckActivePage = () => {
    if (!activePageProduct) return;
    const prompt = `Check this product: ${activePageProduct.title} from ${activePageProduct.seller} ($${activePageProduct.price || ''}). Verify materials and real reviews.`;
    handleStartVerification(prompt, undefined, routingPref);
  };

  return (
    <div className="flex flex-col h-screen text-xs bg-[#131314] text-[#E3E3E3]">
      {/* Offline Banner */}
      {isOffline && (
        <div className="bg-[#FBBC04] text-black px-3 py-1.5 flex items-center gap-2 font-medium">
          <MdWifiOff size={16} />
          <span>Offline mode active: Running on-device AI tasks only.</span>
        </div>
      )}

      {/* Top Header */}
      <div className="p-3 border-b border-[#444746]30 flex items-center justify-between bg-[#1E1F20]">
        <div className="flex items-center gap-2">
          <VerdictLogo size={22} />
          <span className="font-bold text-sm bg-gradient-to-r from-[#4285F4] via-[#9B72CB] to-[#D96570] bg-clip-text text-transparent">
            Verdict
          </span>
        </div>

        <a
          href="https://verdict-app.web.app/app"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1 text-[11px] text-[#C4C7C5] hover:text-[#4285F4]"
          title="Open web app"
        >
          <span>Open Web App</span>
          <MdOpenInNew size={12} />
        </a>
      </div>

      {/* "Check This Product" Quick Action Card (if on a product page) */}
      {activePageProduct && (
        <div className="m-3 p-3 rounded-2xl bg-[#1E1F20] border border-[#444746]30 flex items-center justify-between gap-3 shadow">
          <div className="min-w-0 flex items-center gap-2.5">
            {activePageProduct.imageUrl ? (
              <img
                src={activePageProduct.imageUrl}
                alt={activePageProduct.title}
                className="w-10 h-10 rounded-lg object-cover"
              />
            ) : (
              <MdImage size={24} className="text-[#8E918F]" />
            )}
            <div className="min-w-0">
              <div className="font-semibold text-xs text-[#E3E3E3] truncate">
                {activePageProduct.title}
              </div>
              <div className="text-[11px] text-[#8E918F]">
                {activePageProduct.seller} • ${activePageProduct.price || 'N/A'}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={handleCheckActivePage}
            disabled={loading}
            className="px-3 py-1.5 rounded-full bg-[#4285F4] text-white font-medium hover:opacity-90 shrink-0 text-xs disabled:opacity-40"
          >
            Check
          </button>
        </div>
      )}

      {/* Messages Stream */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {messages.length === 0 && !activePageProduct && (
          <div className="text-center py-16 space-y-2 text-[#8E918F]">
            <VerdictLogo size={36} className="mx-auto opacity-40 mb-2" />
            <p className="font-medium text-[#E3E3E3]">Verdict Side Panel</p>
            <p className="text-[11px] max-w-[220px] mx-auto">
              Right-click any product image to find it, or click &ldquo;Check&rdquo; on any store page.
            </p>
          </div>
        )}

        {messages.map((m) => {
          if (m.role === 'user') {
            return (
              <UserMessageBubble
                key={m.id}
                content={m.content}
                imageUrls={m.imageUrls}
              />
            );
          }

          const reqs = m.payload?.requirements as Requirement[] | undefined;
          const groupedVerdicts = m.payload?.groupedVerdicts as Record<string, ProductVerdict[]> | undefined;

          return (
            <AssistantMessage
              key={m.id}
              content={m.content}
              inferenceSource={m.inferenceSource}
              groundingMeta={m.groundingMeta}
            >
              {reqs && reqs.length > 0 && (
                <RequirementChipsBar requirements={reqs} editable={false} />
              )}

              {groupedVerdicts && (
                <div className="space-y-4 pt-1">
                  {Object.entries(groupedVerdicts).map(([domain, items]) => (
                    <div key={domain} className="space-y-2">
                      <div className="text-[11px] font-bold text-[#8E918F] uppercase">
                        {domain}
                      </div>
                      {items.map((v, idx) => (
                        <VerdictCard key={idx} verdict={v} />
                      ))}
                    </div>
                  ))}
                </div>
              )}
            </AssistantMessage>
          );
        })}

        {activeStep !== null && (
          <StatusStream currentStepIndex={activeStep} />
        )}
      </div>

      {/* Bottom Chat Input */}
      <div className="p-2 border-t border-[#444746]20 bg-[#1E1F20]">
        <ChatInputPill
          onSendMessage={handleStartVerification}
          isLoading={loading}
          routingPref={routingPref}
          onRoutingChange={setRoutingPref}
          placeholder="Ask a question or paste specs..."
        />
      </div>
    </div>
  );
}

const root = document.getElementById('root');
if (root) {
  ReactDOM.createRoot(root).render(
    <React.StrictMode>
      <SidePanelApp />
    </React.StrictMode>,
  );
}

import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import {
  VerdictBadge,
  InferenceBadge,
  VerdictLogo,
  ShimmerBlock,
} from '@verdict/ui';
import {
  subscribeBoardItems,
  removeItemFromBoard,
  runBoardQA,
  createChat,
  addChatMessage,
  type BoardItem,
  type InferenceSourceType,
} from '@verdict/core';
import {
  MdArrowBack,
  MdDelete,
  MdRefresh,
  MdSend,
  MdLaunch,
} from 'react-icons/md';

export function BoardDetailPage() {
  const { id: boardId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<BoardItem[]>([]);
  const [boardName, setBoardName] = useState('Board');

  // Board Q&A State
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaHistory, setQaHistory] = useState<
    Array<{ question: string; answer: string; inferenceSource: InferenceSourceType }>
  >([]);

  useEffect(() => {
    if (!user || !boardId) return;

    const unsubscribe = subscribeBoardItems(user.uid, boardId, (bItems) => {
      setItems(bItems);
    });

    return unsubscribe;
  }, [user, boardId]);

  const handleRemoveItem = async (itemId: string) => {
    if (!user || !boardId) return;
    await removeItemFromBoard(user.uid, boardId, itemId);
  };

  const handleRecheck = async (item: BoardItem) => {
    if (!user) return;
    // Launch fresh verification chat for this item
    const chatId = await createChat(user.uid, `Re-check: ${item.title.slice(0, 35)}`);
    await addChatMessage(user.uid, chatId, {
      role: 'user',
      type: 'text',
      content: `Please re-verify this product: ${item.title} from ${item.seller} (${item.url})`,
    });
    navigate(`/app/chat/${chatId}`);
  };

  const handleAskBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaInput.trim() || qaLoading || items.length === 0) return;

    const q = qaInput.trim();
    setQaInput('');
    setQaLoading(true);

    try {
      const res = await runBoardQA(boardName, items, q);
      setQaHistory((prev) => [
        ...prev,
        {
          question: q,
          answer: res.answer,
          inferenceSource: res.inferenceSource,
        },
      ]);
    } catch (err: any) {
      console.error('Board Q&A error:', err);
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden">
      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--v-outline)]15 pb-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/app/boards')}
              className="p-2 rounded-full hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] hover:text-white transition-colors"
              title="Back to boards"
            >
              <MdArrowBack size={20} />
            </button>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-[var(--v-text-primary)]">
                {boardName}
              </h1>
              <p className="text-xs text-[var(--v-text-secondary)]">
                {items.length} {items.length === 1 ? 'saved product' : 'saved products'}
              </p>
            </div>
          </div>
        </div>

        {/* Saved Items Masonry / Grid */}
        {items.length === 0 ? (
          <div className="text-center py-16 space-y-2 text-[var(--v-text-muted)]">
            <p className="text-sm">No products saved to this board yet.</p>
            <p className="text-xs">Click &ldquo;Save to board&rdquo; on any verdict card during a chat.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--v-outline)]25 overflow-hidden flex flex-col justify-between hover:border-[var(--v-outline)]40 transition-all shadow-sm"
                style={{ backgroundColor: 'var(--v-surface)' }}
              >
                <div>
                  <div className="relative w-full h-44 bg-[var(--v-surface-high)] overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2">
                      <VerdictBadge verdict={item.verdict.verdict} />
                    </div>
                  </div>

                  <div className="p-3.5 space-y-1.5">
                    <h4 className="font-semibold text-xs text-[var(--v-text-primary)] line-clamp-2">
                      {item.title}
                    </h4>
                    <div className="flex items-center justify-between text-xs text-[var(--v-text-secondary)]">
                      <span className="font-bold text-[var(--v-text-primary)]">
                        ${item.price.toFixed(2)}
                      </span>
                      <span>{item.seller}</span>
                    </div>
                    <div className="text-[11px] text-[var(--v-text-muted)]">
                      Trust score: <span className="font-semibold text-[var(--v-green)]">{item.verdict.trustScore.score}/100</span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="p-3 bg-[var(--v-surface-high)] flex items-center justify-between border-t border-[var(--v-outline)]15 text-xs">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--v-text-secondary)] hover:text-[var(--v-blue)]"
                    title="Open store listing"
                  >
                    <span>Store</span>
                    <MdLaunch size={12} />
                  </a>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleRecheck(item)}
                      className="p-1.5 rounded-lg hover:bg-[var(--v-surface-highest)] text-[var(--v-text-secondary)] hover:text-white"
                      title="Re-check claims & pricing"
                    >
                      <MdRefresh size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-1.5 rounded-lg hover:bg-[var(--v-surface-highest)] text-[var(--v-text-secondary)] hover:text-[var(--v-red)]"
                      title="Remove from board"
                    >
                      <MdDelete size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Board Q&A History */}
        {qaHistory.length > 0 && (
          <div className="space-y-4 pt-4 border-t border-[var(--v-outline)]15">
            <h3 className="text-sm font-semibold text-[var(--v-text-muted)] uppercase tracking-wider">
              Board Q&amp;A
            </h3>
            {qaHistory.map((qa, i) => (
              <div
                key={i}
                className="p-4 rounded-2xl space-y-2 border border-[var(--v-outline)]20"
                style={{ backgroundColor: 'var(--v-surface)' }}
              >
                <div className="font-semibold text-xs text-[var(--v-text-primary)]">
                  Q: {qa.question}
                </div>
                <p className="text-xs text-[var(--v-text-secondary)] whitespace-pre-wrap leading-relaxed">
                  {qa.answer}
                </p>
                <div className="pt-1">
                  <InferenceBadge source={qa.inferenceSource} />
                </div>
              </div>
            ))}
          </div>
        )}

        {qaLoading && (
          <div className="p-4 rounded-2xl" style={{ backgroundColor: 'var(--v-surface)' }}>
            <ShimmerBlock lines={3} />
          </div>
        )}
      </div>

      {/* Sticky Bottom: "Ask about this board" */}
      {items.length > 0 && (
        <div className="w-full max-w-[760px] mx-auto px-4 pb-4 pt-2">
          <form
            onSubmit={handleAskBoard}
            className="flex items-center gap-2 p-2 pl-4 rounded-[28px] border border-[var(--v-outline)]30 focus-within:border-[var(--v-blue)] shadow-lg"
            style={{ backgroundColor: 'var(--v-surface)' }}
          >
            <VerdictLogo size={22} className="shrink-0" />
            <input
              type="text"
              placeholder={`Ask about this board (e.g. "Which is best for daily wear under $35?")...`}
              value={qaInput}
              onChange={(e) => setQaInput(e.target.value)}
              disabled={qaLoading}
              className="flex-1 bg-transparent border-0 outline-none text-xs sm:text-sm text-[var(--v-text-primary)] placeholder-[var(--v-text-muted)]"
            />
            <button
              type="submit"
              disabled={!qaInput.trim() || qaLoading}
              className="p-2 rounded-full bg-[var(--v-blue)] text-white hover:opacity-90 disabled:opacity-40"
              title="Ask"
            >
              <MdSend size={16} />
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

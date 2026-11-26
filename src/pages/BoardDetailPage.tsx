import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import {
  VerdictBadge,
  InferenceBadge,
  VerdictLogo,
  AddFromChatModal,
} from '@verdict/ui';
import {
  subscribeBoardItems,
  removeItemFromBoard,
  saveItemToBoard,
  saveItemToLocalBoard,
  getLocalBoards,
  getLocalBoardItems,
  removeLocalBoardItem,
  getChatVerdicts,
  runBoardQA,
  getDoc,
  boardDoc,
  createChat,
  type BoardItem,
  type ProductVerdict,
  type ChatVerdictItem,
  type InferenceSourceType,
} from '@verdict/core';
import {
  MdArrowBack,
  MdDelete,
  MdRefresh,
  MdArrowUpward,
  MdLaunch,
  MdShoppingBag,
  MdSearch,
} from 'react-icons/md';

export function BoardDetailPage() {
  const { id: boardId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<BoardItem[]>([]);
  const [boardName, setBoardName] = useState('Saved Board');

  // Search items from chat modal state
  const [showAddFromChat, setShowAddFromChat] = useState(false);
  const [chatVerdicts, setChatVerdicts] = useState<ChatVerdictItem[]>([]);

  // Board Q&A State
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaHistory, setQaHistory] = useState<
    Array<{
      question: string;
      answer: string;
      inferenceSource: InferenceSourceType;
    }>
  >([]);

  const loadChatVerdicts = useCallback(async () => {
    try {
      const list = await getChatVerdicts(user?.uid);
      setChatVerdicts(list);
    } catch (err) {
      console.warn('Error loading chat verdicts:', err);
    }
  }, [user]);

  useEffect(() => {
    if (!boardId) return;

    if (!user) {
      // Guest / local boards
      const local = getLocalBoards().find((b) => b.id === boardId);
      if (local) setBoardName(local.name);
      setItems(getLocalBoardItems(boardId));

      const handleBoardUpdate = () => {
        const updatedLocal = getLocalBoards().find((b) => b.id === boardId);
        if (updatedLocal) setBoardName(updatedLocal.name);
        setItems(getLocalBoardItems(boardId));
      };
      window.addEventListener('verdict_boards_updated', handleBoardUpdate);
      return () => {
        window.removeEventListener('verdict_boards_updated', handleBoardUpdate);
      };
    }

    getDoc(boardDoc(user.uid, boardId))
      .then((snap) => {
        if (snap.exists() && snap.data()?.name) {
          setBoardName(String(snap.data()!.name));
        }
      })
      .catch(() => {});

    const unsubscribe = subscribeBoardItems(user.uid, boardId, (bItems) => {
      setItems(bItems);
    });

    return unsubscribe;
  }, [user, boardId]);

  // Pre-load chat verdicts when mounting
  useEffect(() => {
    loadChatVerdicts();
  }, [loadChatVerdicts]);

  const handleRemoveItem = async (itemId: string) => {
    if (!boardId) return;
    if (!user) {
      removeLocalBoardItem(boardId, itemId);
      setItems(getLocalBoardItems(boardId));
      return;
    }
    await removeItemFromBoard(user.uid, boardId, itemId);
  };

  const handleAddItemFromChat = async (verdict: ProductVerdict) => {
    if (!boardId) return;
    if (user) {
      await saveItemToBoard(user.uid, boardId, verdict);
    } else {
      saveItemToLocalBoard(boardId, verdict);
      setItems(getLocalBoardItems(boardId));
    }
  };

  const handleRecheck = async (item: BoardItem) => {
    const prompt = `Re-verify this product: ${item.url} (${item.title}) against current price and Reddit reviews.`;
    if (!user) {
      const localId = `chat_${Date.now()}`;
      navigate(`/app/chat/${localId}`, { state: { initialPrompt: prompt } });
      return;
    }
    const chatId = await createChat(user.uid, `Re-check: ${item.title.slice(0, 32)}`);
    navigate(`/app/chat/${chatId}`, { state: { initialPrompt: prompt } });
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
      setQaHistory((prev) => [
        ...prev,
        {
          question: q,
          answer: `Could not run Board Q&A: ${err?.message || 'Check Firebase AI Logic connection.'}`,
          inferenceSource: 'IN_CLOUD',
        },
      ]);
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/app/boards')}
            className="p-1.5 rounded-full hover:bg-[#1E1F20] text-[#C4C7C5] hover:text-[#E3E3E3] transition-colors"
            title="Back to boards"
          >
            <MdArrowBack size={18} />
          </button>
          <h2 className="text-sm font-medium text-[#E3E3E3]">{boardName}</h2>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              loadChatVerdicts();
              setShowAddFromChat(true);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#8AB4F8] border border-[#282A2C] hover:border-[#8AB4F8]/40 transition-colors cursor-pointer"
            title="Search and add products from chats"
          >
            <MdSearch size={15} />
            <span>Search from Chat</span>
          </button>
          <span className="text-xs text-[#8E918F]">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 space-y-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                {boardName}
              </h1>
              <p className="text-xs sm:text-sm text-[#C4C7C5] mt-1">
                {items.length} {items.length === 1 ? 'saved product' : 'saved products'} in this collection
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                loadChatVerdicts();
                setShowAddFromChat(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs sm:text-sm font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#8AB4F8]/40 transition-colors cursor-pointer self-start sm:self-center"
            >
              <MdSearch size={16} className="text-[#8AB4F8]" />
              <span>Add from Chat</span>
            </button>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-16 space-y-3 rounded-2xl border border-dashed border-[#282A2C] p-8">
              <MdShoppingBag size={36} className="mx-auto text-[#8E918F] opacity-40" />
              <h3 className="text-base font-semibold text-[#E3E3E3]">No saved products yet</h3>
              <p className="text-xs sm:text-sm text-[#8E918F] max-w-sm mx-auto leading-relaxed">
                Add verified products from your chat history or run new verifications in chat.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    loadChatVerdicts();
                    setShowAddFromChat(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#8AB4F8] hover:bg-[#A8C7FA] text-[#001D35] transition-all shadow-sm cursor-pointer"
                >
                  <MdSearch size={16} />
                  <span>Search items from chat</span>
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/app')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] transition-colors cursor-pointer"
                >
                  Verify a product
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[#282A2C] overflow-hidden flex flex-col justify-between hover:border-[#3C4043] transition-all shadow-sm hover:shadow-md bg-[#1E1F20]"
                >
                  <div>
                    <div className="relative w-full h-44 bg-[#131314] overflow-hidden flex items-center justify-center">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <MdShoppingBag size={36} className="text-[#8E918F] opacity-50" />
                      )}
                      <div className="absolute top-2 right-2">
                        <VerdictBadge verdict={item.verdict.verdict} />
                      </div>
                    </div>

                    <div className="p-4 space-y-2">
                      <h4 className="font-semibold text-xs sm:text-sm text-[#E3E3E3] line-clamp-2">
                        {item.title}
                      </h4>
                      <div className="flex items-center justify-between text-xs text-[#C4C7C5]">
                        <span className="font-bold text-[#E3E3E3]">
                          {item.price > 0
                            ? item.currency === 'INR'
                              ? `₹${item.price.toLocaleString('en-IN')}`
                              : `$${item.price.toFixed(2)}`
                            : 'Check seller'}
                        </span>
                        <span>{item.seller}</span>
                      </div>
                      <div className="text-[11px] text-[#8E918F]">
                        Trust score:{' '}
                        <span className="font-semibold text-[#34A853]">
                          {item.verdict.trustScore.score}/100
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 bg-[#171819] flex items-center justify-between border-t border-[#282A2C] text-xs">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#C4C7C5] hover:text-[#8AB4F8]"
                      title="Open real product page"
                    >
                      <span>Store</span>
                      <MdLaunch size={12} />
                    </a>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleRecheck(item)}
                        className="p-1.5 rounded-lg hover:bg-[#282A2C] text-[#C4C7C5] hover:text-white"
                        title="Re-check claims & pricing"
                      >
                        <MdRefresh size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="p-1.5 rounded-lg hover:bg-[#282A2C] text-[#8E918F] hover:text-[#EA4335]"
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

          {items.length > 0 && (
            <div className="rounded-3xl border border-[#282A2C] bg-[#1E1F20] p-5 sm:p-7 space-y-5 max-w-4xl shadow-md">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <VerdictLogo size={22} />
                  <h3 className="font-semibold text-sm sm:text-base text-[#E3E3E3]">
                    Ask AI about this board
                  </h3>
                </div>
                <InferenceBadge source="IN_CLOUD" />
              </div>

              {qaHistory.length > 0 && (
                <div className="space-y-3">
                  {qaHistory.map((item, i) => (
                    <div
                      key={i}
                      className="p-3.5 sm:p-4 rounded-2xl bg-[#131314] border border-[#282A2C] space-y-2 text-xs sm:text-sm"
                    >
                      <div className="font-medium text-[#8AB4F8]">
                        Q: {item.question}
                      </div>
                      <div className="text-[#E3E3E3] leading-relaxed">
                        {item.answer}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <form
                onSubmit={handleAskBoard}
                className="relative flex items-center rounded-full bg-[#131314] border border-[#282A2C] focus-within:border-[#3C4043] focus-within:ring-1 focus-within:ring-[#4285F4]/30 px-3 py-1.5 transition-all shadow-sm"
              >
                <input
                  type="text"
                  placeholder={`Ask a question comparing ${items.length} items in ${boardName}...`}
                  value={qaInput}
                  onChange={(e) => setQaInput(e.target.value)}
                  className="flex-1 px-3 py-2 bg-transparent border-0 text-xs sm:text-sm text-[#E3E3E3] placeholder-[#8E918F] outline-none"
                />
                <button
                  type="submit"
                  disabled={!qaInput.trim() || qaLoading}
                  className="w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-r from-[#4285F4] to-[#9B72CB] text-white disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-all shrink-0"
                  title="Send question"
                >
                  <MdArrowUpward size={16} />
                </button>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Add From Chat Modal */}
      <AddFromChatModal
        isOpen={showAddFromChat}
        boardName={boardName}
        chatProducts={chatVerdicts}
        existingUrls={new Set(items.map((i) => i.url))}
        onAddItem={handleAddItemFromChat}
        onClose={() => setShowAddFromChat(false)}
        onNavigateToChat={(targetChatId) => navigate(`/app/chat/${targetChatId}`)}
      />
    </div>
  );
}

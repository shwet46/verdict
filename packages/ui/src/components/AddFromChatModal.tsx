import React, { useState, useMemo } from 'react';
import {
  MdClose,
  MdSearch,
  MdChatBubbleOutline,
  MdCheck,
  MdAdd,
  MdShoppingBag,
  MdLaunch,
} from 'react-icons/md';
import { VerdictBadge } from './VerdictBadge';
import type { ProductVerdict, ChatVerdictItem } from '@verdict/core';

export interface AddFromChatModalProps {
  isOpen: boolean;
  boardName: string;
  chatProducts: ChatVerdictItem[];
  existingUrls: Set<string>;
  onAddItem: (verdict: ProductVerdict) => Promise<void> | void;
  onClose: () => void;
  onNavigateToChat?: (chatId: string) => void;
}

type VerdictFilter = 'all' | 'Buy' | 'Maybe' | 'Skip';

export function AddFromChatModal({
  isOpen,
  boardName,
  chatProducts,
  existingUrls,
  onAddItem,
  onClose,
  onNavigateToChat,
}: AddFromChatModalProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<VerdictFilter>('all');
  const [addingUrls, setAddingUrls] = useState<Set<string>>(new Set());
  const [sessionAddedUrls, setSessionAddedUrls] = useState<Set<string>>(new Set());
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());

  const handleAdd = async (verdict: ProductVerdict) => {
    const url = verdict.listing.url;
    if (existingUrls.has(url) || sessionAddedUrls.has(url) || addingUrls.has(url)) return;

    setAddingUrls((prev) => new Set(prev).add(url));
    try {
      await onAddItem(verdict);
      setSessionAddedUrls((prev) => new Set(prev).add(url));
    } finally {
      setAddingUrls((prev) => {
        const next = new Set(prev);
        next.delete(url);
        return next;
      });
    }
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return chatProducts.filter((item) => {
      if (selectedFilter !== 'all' && item.verdict.verdict !== selectedFilter) {
        return false;
      }
      if (!q) return true;
      const titleMatch = item.verdict.listing.title.toLowerCase().includes(q);
      const sellerMatch = item.verdict.listing.seller.toLowerCase().includes(q);
      const chatMatch = item.chatTitle.toLowerCase().includes(q);
      return titleMatch || sellerMatch || chatMatch;
    });
  }, [chatProducts, searchQuery, selectedFilter]);

  if (!isOpen) return null;

  const counts = {
    all: chatProducts.length,
    Buy: chatProducts.filter((p) => p.verdict.verdict === 'Buy').length,
    Maybe: chatProducts.filter((p) => p.verdict.verdict === 'Maybe').length,
    Skip: chatProducts.filter((p) => p.verdict.verdict === 'Skip').length,
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl overflow-hidden border border-[#282A2C] shadow-2xl bg-[#1E1F20]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#282A2C] shrink-0 bg-[#1E1F20]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#131314] border border-[#282A2C] flex items-center justify-center text-[#8AB4F8] shrink-0">
              <MdChatBubbleOutline size={20} />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-semibold text-[#E3E3E3] truncate">
                Search Products from Chat
              </h2>
              <p className="text-xs text-[#8E918F] truncate mt-0.5">
                Add verified items from your chats into <span className="text-[#C4C7C5] font-medium">"{boardName}"</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[#282A2C] text-[#C4C7C5] hover:text-white transition-colors cursor-pointer"
            title="Close"
          >
            <MdClose size={18} />
          </button>
        </div>

        {/* Search & Filter Bar */}
        <div className="p-4 sm:p-5 border-b border-[#282A2C] bg-[#171819] space-y-3 shrink-0">
          <div className="relative flex items-center">
            <MdSearch size={18} className="absolute left-3.5 text-[#8E918F]" />
            <input
              type="text"
              placeholder="Search by product title, brand/seller, or chat name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#131314] border border-[#282A2C] text-xs sm:text-sm text-[#E3E3E3] placeholder-[#8E918F] outline-none focus:border-[#8AB4F8] focus:ring-1 focus:ring-[#8AB4F8]/40 transition-all"
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 p-1 rounded-full text-[#8E918F] hover:text-[#E3E3E3]"
              >
                <MdClose size={15} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 text-xs select-none">
            {(['all', 'Buy', 'Maybe', 'Skip'] as VerdictFilter[]).map((filter) => {
              const active = selectedFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setSelectedFilter(filter)}
                  className={`px-3 py-1.5 rounded-full font-medium transition-all flex items-center gap-1.5 shrink-0 cursor-pointer ${
                    active
                      ? 'bg-[#8AB4F8] text-[#001D35] shadow-sm'
                      : 'bg-[#131314] hover:bg-[#282A2C] text-[#C4C7C5] border border-[#282A2C]'
                  }`}
                >
                  <span className="capitalize">{filter === 'all' ? 'All Products' : filter}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      active ? 'bg-[#001D35]/20 text-[#001D35] font-semibold' : 'bg-[#282A2C] text-[#8E918F]'
                    }`}
                  >
                    {counts[filter]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Products List */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-3">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-14 space-y-3">
              <MdShoppingBag size={36} className="mx-auto text-[#8E918F] opacity-30" />
              <div className="text-sm font-medium text-[#E3E3E3]">
                {chatProducts.length === 0
                  ? 'No verified products in your chat history yet'
                  : 'No products match your search or filter'}
              </div>
              <p className="text-xs text-[#8E918F] max-w-sm mx-auto">
                {chatProducts.length === 0
                  ? 'Ask Verdict to audit or recommend products in Chat, and they will appear here ready to save.'
                  : 'Try typing a different keyword or switching the verdict filter tab.'}
              </p>
            </div>
          ) : (
            filteredProducts.map((item, idx) => {
              const url = item.verdict.listing.url;
              const isAlreadySaved = existingUrls.has(url) || sessionAddedUrls.has(url);
              const isAdding = addingUrls.has(url);
              const imgFailed = failedImages.has(url);
              const isINR = item.verdict.listing.currency === 'INR';
              const priceDisplay =
                item.verdict.listing.price > 0
                  ? isINR
                    ? `₹${Math.round(item.verdict.listing.price).toLocaleString('en-IN')}`
                    : `$${item.verdict.listing.price.toFixed(2)}`
                  : 'Check store';

              return (
                <div
                  key={`${url}-${idx}`}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-2xl bg-[#131314] border border-[#282A2C] hover:border-[#3C4043] transition-all"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    <div className="w-14 h-14 rounded-xl bg-[#1E1F20] border border-[#282A2C] overflow-hidden flex items-center justify-center shrink-0">
                      {item.verdict.listing.imageUrl && !imgFailed ? (
                        <img
                          src={item.verdict.listing.imageUrl}
                          alt={item.verdict.listing.title}
                          onError={() =>
                            setFailedImages((prev) => new Set(prev).add(url))
                          }
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <MdShoppingBag size={22} className="text-[#8E918F]" />
                      )}
                    </div>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <VerdictBadge verdict={item.verdict.verdict} />
                        <span className="text-[11px] font-medium text-[#8E918F]">
                          {item.verdict.listing.seller}
                        </span>
                      </div>

                      <h4
                        className="text-xs sm:text-sm font-semibold text-[#E3E3E3] truncate"
                        title={item.verdict.listing.title}
                      >
                        {item.verdict.listing.title}
                      </h4>

                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#8E918F]">
                        <span className="text-[#E3E3E3] font-medium">{priceDisplay}</span>
                        <span>•</span>
                        <span>Trust: {item.verdict.trustScore.score}/100</span>
                        <span>•</span>
                        {onNavigateToChat ? (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onNavigateToChat(item.chatId);
                            }}
                            className="text-[#8AB4F8] hover:underline inline-flex items-center gap-1 cursor-pointer truncate max-w-[180px]"
                            title={`Open chat: ${item.chatTitle}`}
                          >
                            <span>Chat: {item.chatTitle}</span>
                          </button>
                        ) : (
                          <span className="truncate max-w-[160px]">Chat: {item.chatTitle}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <a
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="p-2 rounded-xl bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#8AB4F8] border border-[#282A2C] transition-colors"
                      title="View real product page"
                    >
                      <MdLaunch size={14} />
                    </a>

                    <button
                      type="button"
                      disabled={isAlreadySaved || isAdding}
                      onClick={() => handleAdd(item.verdict)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                        isAlreadySaved
                          ? 'bg-[#34A853]/15 text-[#34A853] border border-[#34A853]/30 cursor-default'
                          : 'bg-[#8AB4F8] hover:bg-[#A8C7FA] text-[#001D35] shadow-sm disabled:opacity-40'
                      }`}
                    >
                      {isAlreadySaved ? (
                        <>
                          <MdCheck size={14} />
                          <span>Added</span>
                        </>
                      ) : isAdding ? (
                        <span>Adding...</span>
                      ) : (
                        <>
                          <MdAdd size={14} />
                          <span>Add to Board</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-[#282A2C] flex items-center justify-between text-xs text-[#8E918F] bg-[#1E1F20] shrink-0">
          <span>
            {chatProducts.length} {chatProducts.length === 1 ? 'product' : 'products'} found across your chats
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-[#131314] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] transition-colors cursor-pointer"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import {
  subscribeRecentChats,
  deleteChat,
  type Chat,
} from '@verdict/core';
import {
  MdSearch,
  MdHistory,
  MdDelete,
  MdChatBubbleOutline,
  MdArrowForward,
} from 'react-icons/md';

export function HistoryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [chats, setChats] = useState<Chat[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeRecentChats(user.uid, (cList) => {
      setChats(cList);
    });
    return unsubscribe;
  }, [user]);

  // Filtered by keyword or semantic query
  const filteredChats = chats.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const titleMatch = c.title.toLowerCase().includes(q);
    const reqMatch = (c.requirements || []).some(
      (r) => r.value.toLowerCase().includes(q) || r.label.toLowerCase().includes(q),
    );
    return titleMatch || reqMatch;
  });

  const handleDelete = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    if (!user || !window.confirm('Delete this verification history?')) return;
    await deleteChat(user.uid, chatId);
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-8">
      {/* Header */}
      <div className="border-b border-[var(--v-outline)]15 pb-6 space-y-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight gradient-text">History</h1>
          <p className="text-sm text-[var(--v-text-secondary)] mt-1">
            Search past product verification sessions via keywords or semantic concepts.
          </p>
        </div>

        {/* Search Bar */}
        <div className="w-full max-w-xl">
          <div
            className="flex items-center gap-3 px-4 py-2.5 rounded-2xl border border-[var(--v-outline)]30 focus-within:border-[var(--v-blue)] shadow-sm"
            style={{ backgroundColor: 'var(--v-surface)' }}
          >
            <MdSearch size={20} className="text-[var(--v-text-muted)]" />
            <input
              type="text"
              placeholder="Search by product, material, brand, or requirements..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="flex-1 bg-transparent border-0 outline-none text-xs sm:text-sm text-[var(--v-text-primary)] placeholder-[var(--v-text-muted)]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-xs text-[var(--v-text-muted)] hover:text-white"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* History List */}
      {filteredChats.length === 0 ? (
        <div className="text-center py-20 space-y-3">
          <MdHistory size={48} className="mx-auto text-[var(--v-text-muted)] opacity-40" />
          <h3 className="text-base font-semibold text-[var(--v-text-primary)]">
            {searchQuery ? 'No matching verifications found' : 'No history yet'}
          </h3>
          <p className="text-xs text-[var(--v-text-secondary)] max-w-sm mx-auto">
            {searchQuery
              ? 'Try searching with different terms or categories.'
              : 'Start verifying products in chat to build your shopping verification history.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3 max-w-4xl">
          {filteredChats.map((chat) => (
            <div
              key={chat.id}
              onClick={() => navigate(`/app/chat/${chat.id}`)}
              className="group cursor-pointer p-4 rounded-2xl border border-[var(--v-outline)]20 hover:border-[var(--v-outline)]40 transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-sm hover:shadow"
              style={{ backgroundColor: 'var(--v-surface)' }}
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-[var(--v-surface-high)] text-[var(--v-blue)] shrink-0 mt-0.5">
                  <MdChatBubbleOutline size={20} />
                </div>

                <div className="min-w-0 space-y-1">
                  <h3 className="font-semibold text-sm text-[var(--v-text-primary)] group-hover:text-[var(--v-blue)] transition-colors truncate">
                    {chat.title}
                  </h3>
                  <div className="text-[11px] text-[var(--v-text-muted)]">
                    {chat.updatedAt.toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>

                  {/* Requirements Preview */}
                  {chat.requirements && chat.requirements.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      {chat.requirements.slice(0, 4).map((r, i) => (
                        <span
                          key={i}
                          className="px-2 py-0.5 rounded-full text-[10px] bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] border border-[var(--v-outline)]15"
                        >
                          {r.label}: {r.value}
                        </span>
                      ))}
                      {chat.requirements.length > 4 && (
                        <span className="text-[10px] text-[var(--v-text-muted)]">
                          +{chat.requirements.length - 4} more
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={(e) => handleDelete(e, chat.id)}
                  className="p-2 rounded-lg opacity-0 group-hover:opacity-100 hover:bg-[var(--v-surface-high)] text-[var(--v-text-muted)] hover:text-[var(--v-red)] transition-opacity"
                  title="Delete verification session"
                >
                  <MdDelete size={18} />
                </button>
                <div className="p-2 rounded-lg text-[var(--v-text-muted)] group-hover:text-[var(--v-blue)] transition-colors">
                  <MdArrowForward size={18} />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

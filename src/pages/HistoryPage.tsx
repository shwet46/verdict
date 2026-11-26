import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ConfirmModal } from '@verdict/ui';
import {
  subscribeRecentChats,
  deleteChat,
  updateChat,
  getLocalChats,
  deleteLocalChat,
  updateLocalChatTitle,
  safeParseDate,
  type Chat,
} from '@verdict/core';
import {
  MdSearch,
  MdHistory,
  MdDelete,
  MdEdit,
  MdCheck,
  MdChatBubbleOutline,
  MdArrowForward,
  MdClose,
} from 'react-icons/md';

export function HistoryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [chats, setChats] = useState<Chat[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [deletingChatId, setDeletingChatId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const editInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (editingChatId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingChatId]);

  useEffect(() => {
    if (!user) {
      setChats(getLocalChats());
      const handleUpdate = () => setChats(getLocalChats());
      window.addEventListener('verdict_chats_updated', handleUpdate);
      return () => window.removeEventListener('verdict_chats_updated', handleUpdate);
    }
    const unsubscribe = subscribeRecentChats(user.uid, (cList) => {
      setChats(cList);
    });
    return unsubscribe;
  }, [user]);

  const filteredChats = chats.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    const titleMatch = c.title.toLowerCase().includes(q);
    const reqMatch = (c.requirements || []).some(
      (r) =>
        r.value.toLowerCase().includes(q) || r.label.toLowerCase().includes(q),
    );
    return titleMatch || reqMatch;
  });

  const handleDeleteClick = (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    setDeletingChatId(chatId);
  };

  const handleConfirmDelete = async () => {
    if (!deletingChatId) return;
    const targetId = deletingChatId;
    setDeletingChatId(null);
    if (!user) {
      deleteLocalChat(targetId);
      setChats(getLocalChats());
      return;
    }
    await deleteChat(user.uid, targetId);
  };

  const handleStartEdit = (e: React.MouseEvent, chat: Chat) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setEditTitle(chat.title);
  };

  const handleCancelEdit = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingChatId(null);
    setEditTitle('');
  };

  const handleSaveTitle = async (e: React.MouseEvent | React.FormEvent, chatId: string) => {
    e.stopPropagation();
    e.preventDefault();
    const trimmed = editTitle.trim();
    if (!trimmed) {
      handleCancelEdit();
      return;
    }

    setIsSaving(true);
    try {
      setChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, title: trimmed } : c)),
      );
      updateLocalChatTitle(chatId, trimmed);

      if (user) {
        await updateChat(user.uid, chatId, { title: trimmed });
      }
      setEditingChatId(null);
    } catch (err) {
      console.error('Failed to update chat title:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Header Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdHistory size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">History</h2>
        </div>
        <span className="text-xs text-[#8E918F]">
          {filteredChats.length} {filteredChats.length === 1 ? 'session' : 'sessions'}
        </span>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10">
        <div className="max-w-4xl mx-auto space-y-8">
          {/* Page Title & Search Bar */}
          <div className="space-y-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Verification History
              </h1>
              <p className="text-sm text-[#C4C7C5] mt-1">
                Search and revisit past product verification sessions, audited claims, and saved verdicts.
              </p>
            </div>

            {/* Gemini-style Search Bar */}
            <div className="w-full">
              <div className="flex items-center gap-3 px-4 py-3 rounded-full border border-[#282A2C] bg-[#1E1F20] shadow-sm transition-all focus-within:border-[#3C4043] focus-within:ring-1 focus-within:ring-[#4285F4]/30">
                <MdSearch size={20} className="text-[#8E918F] shrink-0" />
                <input
                  type="text"
                  placeholder="Search by product, material, brand, or constraints..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="flex-1 bg-transparent border-0 outline-none text-sm text-[#E3E3E3] placeholder-[#8E918F]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="p-1 rounded-full text-[#8E918F] hover:text-[#E3E3E3] hover:bg-[#282A2C] transition-colors"
                    title="Clear search"
                  >
                    <MdClose size={16} />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* History List */}
          {filteredChats.length === 0 ? (
            <div className="text-center py-20 space-y-3.5 rounded-2xl border border-dashed border-[#282A2C] p-8">
              <div className="w-12 h-12 rounded-2xl bg-[#1E1F20] border border-[#282A2C] flex items-center justify-center text-[#8E918F] mx-auto">
                <MdHistory size={24} />
              </div>
              <h3 className="text-base font-semibold text-[#E3E3E3]">
                {searchQuery ? 'No matching verifications found' : 'No history yet'}
              </h3>
              <p className="text-xs sm:text-sm text-[#8E918F] max-w-sm mx-auto leading-relaxed">
                {searchQuery
                  ? 'Try searching with different keywords like titanium, headphones, or huggie hoops.'
                  : 'Start verifying products in chat to build your shopping verification history.'}
              </p>
              {!searchQuery && (
                <button
                  type="button"
                  onClick={() => navigate('/app')}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] transition-colors mt-2"
                >
                  Start a verification
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredChats.map((chat) => (
                <div
                  key={chat.id}
                  onClick={() => navigate(`/app/chat/${chat.id}`)}
                  className="group cursor-pointer p-4 sm:p-5 rounded-2xl border border-[#282A2C] hover:border-[#3C4043] bg-[#1E1F20] hover:bg-[#282A2C]/50 transition-all duration-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-sm"
                >
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div className="p-2.5 rounded-xl bg-[#131314] text-[#8AB4F8] border border-[#282A2C] shrink-0 mt-0.5">
                      <MdChatBubbleOutline size={18} />
                    </div>

                    <div className="min-w-0 space-y-1 flex-1">
                      {editingChatId === chat.id ? (
                        <div
                          className="pt-0.5 pb-1 space-y-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <form
                            onSubmit={(e) => handleSaveTitle(e, chat.id)}
                            className="flex items-center gap-2 max-w-md"
                          >
                            <input
                              ref={editInputRef}
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  e.stopPropagation();
                                  handleCancelEdit();
                                }
                              }}
                              disabled={isSaving}
                              className="flex-1 bg-[#131314] text-[#E3E3E3] text-sm font-medium px-3 py-1.5 rounded-xl border border-[#444746] focus:border-[#8AB4F8] focus:ring-1 focus:ring-[#8AB4F8]/40 outline-none transition-all placeholder-[#8E918F]"
                              placeholder="Enter verification title..."
                            />
                            <button
                              type="submit"
                              disabled={isSaving || !editTitle.trim()}
                              className="p-1.5 rounded-xl bg-[#8AB4F8]/15 hover:bg-[#8AB4F8]/25 text-[#8AB4F8] hover:text-white border border-[#8AB4F8]/30 transition-all cursor-pointer disabled:opacity-50"
                              title="Save title"
                            >
                              <MdCheck size={18} />
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelEdit}
                              disabled={isSaving}
                              className="p-1.5 rounded-xl hover:bg-[#282A2C] text-[#8E918F] hover:text-[#E3E3E3] transition-all cursor-pointer"
                              title="Cancel"
                            >
                              <MdClose size={18} />
                            </button>
                          </form>
                          <span className="text-[10px] text-[#8E918F]">
                            Press Enter to save, Escape to cancel
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold text-sm text-[#E3E3E3] group-hover:text-[#8AB4F8] transition-colors truncate">
                            {chat.title}
                          </h3>
                          <button
                            type="button"
                            onClick={(e) => handleStartEdit(e, chat)}
                            className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-[#8E918F] hover:text-[#8AB4F8] hover:bg-[#282A2C] transition-all cursor-pointer"
                            title="Edit chat title"
                            aria-label={`Edit ${chat.title}`}
                          >
                            <MdEdit size={14} />
                          </button>
                        </div>
                      )}
                      <div className="text-[11px] text-[#8E918F]">
                        {safeParseDate(chat.updatedAt || chat.createdAt).toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </div>

                      {/* Requirements Preview */}
                      {chat.requirements && chat.requirements.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-1.5">
                          {chat.requirements.slice(0, 4).map((r, i) => (
                            <span
                              key={i}
                              className="px-2.5 py-0.5 rounded-full text-[10px] bg-[#131314] text-[#C4C7C5] border border-[#282A2C]"
                            >
                              <strong className="text-[#8E918F]">{r.label}:</strong>{' '}
                              {r.value}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-center">
                    {editingChatId !== chat.id && (
                      <button
                        type="button"
                        onClick={(e) => handleStartEdit(e, chat)}
                        className="p-2 rounded-xl opacity-0 group-hover:opacity-100 hover:bg-[#282A2C] text-[#8E918F] hover:text-[#8AB4F8] transition-all cursor-pointer"
                        title="Edit chat title"
                        aria-label={`Edit ${chat.title}`}
                      >
                        <MdEdit size={18} />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={(e) => handleDeleteClick(e, chat.id)}
                      className="p-2 rounded-xl opacity-0 group-hover:opacity-100 hover:bg-[#282A2C] text-[#8E918F] hover:text-[#EA4335] transition-all cursor-pointer"
                      title="Delete verification session"
                      aria-label={`Delete ${chat.title}`}
                    >
                      <MdDelete size={18} />
                    </button>
                    <div className="p-2 rounded-xl text-[#8E918F] group-hover:text-[#8AB4F8] transition-colors">
                      <MdArrowForward size={18} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Delete Confirmation Modal */}
          <ConfirmModal
            isOpen={Boolean(deletingChatId)}
            title="Delete Verification Session"
            description="Are you sure you want to delete this product verification session? All audited specs, claims, and messages will be permanently removed."
            confirmLabel="Delete Session"
            isDestructive={true}
            onConfirm={handleConfirmDelete}
            onClose={() => setDeletingChatId(null)}
          />
        </div>
      </div>
    </div>
  );
}

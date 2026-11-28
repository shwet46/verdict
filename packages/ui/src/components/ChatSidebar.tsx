import React, { useEffect, useRef, useState } from 'react';
import {
  MdAdd,
  MdMenu,
  MdGridView,
  MdTrendingUp,
  MdHistory,
  MdSettings,
  MdScience,
  MdDelete,
  MdEdit,
  MdCheck,
  MdClose,
  MdLogout,
  MdLogin,
  MdChatBubbleOutline,
} from 'react-icons/md';
import { VerdictLogo } from './VerdictLogo';
import { ConfirmModal } from './ConfirmModal';
import type { Chat } from '@verdict/core';

interface ChatSidebarProps {
  chats: Chat[];
  activeChatId?: string;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat?: (chatId: string) => void;
  onRenameChat?: (chatId: string, newTitle: string) => Promise<void> | void;
  onNavigate: (route: string) => void;
  currentRoute?: string;
  user?: {
    displayName?: string | null;
    email?: string | null;
    photoURL?: string | null;
  } | null;
  onSignIn?: () => void;
  onSignOut?: () => void;
  onToggleHybrid?: () => void;
  isHybridOnline?: boolean;
}

export function ChatSidebar({
  chats = [],
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onRenameChat,
  onNavigate,
  currentRoute = '/app',
  user,
  onSignIn,
  onSignOut,
  onToggleHybrid,
  isHybridOnline = true,
}: ChatSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [width, setWidth] = useState(260);
  const [resizing, setResizing] = useState(false);
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [deletingChat, setDeletingChat] = useState<Chat | null>(null);
  const renameInputRef = useRef<HTMLInputElement>(null);
  const sidebarRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (editingChatId && renameInputRef.current) {
      renameInputRef.current.focus();
      renameInputRef.current.select();
    }
  }, [editingChatId]);

  const handleStartRename = (e: React.MouseEvent, chat: Chat) => {
    e.stopPropagation();
    setEditingChatId(chat.id);
    setEditTitle(chat.title);
  };

  const handleCancelRename = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setEditingChatId(null);
    setEditTitle('');
  };

  const handleSaveRename = async (e: React.MouseEvent | React.FormEvent, chatId: string) => {
    e.stopPropagation();
    e.preventDefault();
    const trimmed = editTitle.trim();
    if (!trimmed) {
      handleCancelRename();
      return;
    }

    setIsSaving(true);
    try {
      if (onRenameChat) {
        await onRenameChat(chatId, trimmed);
      }
      setEditingChatId(null);
    } catch (err) {
      console.error('Failed to rename chat:', err);
    } finally {
      setIsSaving(false);
    }
  };

  useEffect(() => {
    if (!resizing) return;

    const handlePointerMove = (event: PointerEvent) => {
      const nextWidth = Math.min(420, Math.max(220, event.clientX));
      setWidth(nextWidth);
    };
    const handlePointerUp = () => setResizing(false);

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [resizing]);

  const userName = user?.displayName || 'Guest';
  const userEmail = user?.email || 'Not signed in';
  const initial = userName.charAt(0).toUpperCase() || 'G';

  const workspaceNavItems = [
    { label: 'Boards', icon: MdGridView, route: '/app/boards' },
    { label: 'History', icon: MdHistory, route: '/app/history' },
    { label: 'Trending', icon: MdTrendingUp, route: '/app/trending' },
    { label: 'Test Suite', icon: MdScience, route: '/app/test-suite' },
    { label: 'Settings', icon: MdSettings, route: '/app/settings' },
  ];

  return (
    <aside
      ref={sidebarRef}
      className={`relative z-30 flex h-screen shrink-0 select-none flex-col justify-between bg-[#131314] ${
        resizing ? '' : 'transition-[width] duration-200'
      }`}
      style={{
        width: collapsed ? 68 : width,
        borderRight: '1px solid rgba(68,71,70,0.40)',
      }}
    >
      {/* Top Header & New Chat Action */}
      <div className="p-3">
        {/* Top Header Row */}
        {!collapsed ? (
          <div className="flex h-10 items-center justify-between px-2">
            <div
              className="flex items-center gap-2.5 cursor-pointer"
              onClick={() => onNavigate('/app')}
            >
              <VerdictLogo size={22} />
              <span className="font-semibold text-[15px] text-[#E3E3E3] tracking-tight">
                Verdict
              </span>
            </div>

            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-full hover:bg-[#1E1F20] text-[#8E918F] hover:text-[#E3E3E3] transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <MdMenu size={20} />
            </button>
          </div>
        ) : (
          <div className="flex justify-center pt-0.5">
            <button
              type="button"
              onClick={() => setCollapsed(false)}
              className="w-10 h-10 rounded-full flex items-center justify-center hover:bg-[#1E1F20] text-[#8E918F] hover:text-[#E3E3E3] transition-colors cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <MdMenu size={22} />
            </button>
          </div>
        )}

        {/* Space Above the New Chat Button */}
        <div className={collapsed ? 'mt-4 flex justify-center' : 'mt-4 px-1'}>
          {!collapsed ? (
            <button
              type="button"
              onClick={onNewChat}
              className="flex h-10 w-full items-center gap-2.5 rounded-full border border-[#282A2C] bg-[#1E1F20] px-4 text-xs font-medium text-[#E3E3E3] transition-all hover:bg-[#282A2C] hover:border-[#3C4043] cursor-pointer shadow-sm"
              title="New verification chat"
            >
              <MdAdd size={18} className="shrink-0 text-[#8AB4F8]" />
              <span>New chat</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNewChat}
              className="w-10 h-10 rounded-full border border-[#282A2C] bg-[#1E1F20] flex items-center justify-center text-[#8AB4F8] hover:text-white hover:bg-[#282A2C] hover:border-[#3C4043] transition-all cursor-pointer shadow-sm"
              title="New chat"
            >
              <MdAdd size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Middle: Content depending on Collapsed / Expanded View */}
      <div className="flex-1 overflow-y-auto px-2.5 py-1 space-y-4">
        {!collapsed ? (
          /* EXPANDED VIEW */
          <>
            {/* Chat History Section */}
            <div className="space-y-1">
              <div className="flex items-center justify-between px-3.5 pt-1 pb-1">
                <span className="text-[11px] font-medium tracking-wide uppercase text-[#8E918F]">
                  Chat History
                </span>
                {chats.length > 0 && (
                  <span className="text-[10px] text-[#8E918F] bg-[#1E1F20] px-1.5 py-0.5 rounded-full border border-[#282A2C]">
                    {chats.length}
                  </span>
                )}
              </div>

              {chats.length > 0 ? (
                <div className="space-y-0.5 max-h-[340px] overflow-y-auto pr-1">
                  {chats.map((chat) => {
                    const isActive = chat.id === activeChatId;
                    const isEditing = chat.id === editingChatId;

                    if (isEditing) {
                      return (
                        <div
                          key={chat.id}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#1E1F20] border border-[#3C4043] w-full text-xs shadow-sm"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <MdChatBubbleOutline size={13} className="shrink-0 text-[#8AB4F8]" />
                          <form
                            onSubmit={(e) => handleSaveRename(e, chat.id)}
                            className="flex items-center gap-1 min-w-0 flex-1"
                          >
                            <input
                              ref={renameInputRef}
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Escape') {
                                  e.stopPropagation();
                                  handleCancelRename();
                                }
                              }}
                              disabled={isSaving}
                              className="w-full bg-transparent text-xs text-[#E3E3E3] outline-none font-medium px-1 py-0.5 border-b border-[#8AB4F8] placeholder-[#8E918F]"
                              placeholder="Chat title..."
                            />
                            <button
                              type="submit"
                              disabled={isSaving || !editTitle.trim()}
                              className="p-1 rounded text-[#8AB4F8] hover:text-white cursor-pointer disabled:opacity-50"
                              title="Save title"
                              aria-label="Save title"
                            >
                              <MdCheck size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={handleCancelRename}
                              disabled={isSaving}
                              className="p-1 rounded text-[#8E918F] hover:text-[#E3E3E3] cursor-pointer"
                              title="Cancel"
                              aria-label="Cancel editing"
                            >
                              <MdClose size={13} />
                            </button>
                          </form>
                        </div>
                      );
                    }

                    return (
                      <div
                        key={chat.id}
                        onClick={() => onSelectChat(chat.id)}
                        className={`group relative flex items-center justify-between px-3.5 py-2 rounded-full cursor-pointer text-xs transition-colors ${
                          isActive
                            ? 'bg-[#282A2C] text-[#8AB4F8] font-medium'
                            : 'text-[#C4C7C5] hover:bg-[#1E1F20] hover:text-[#E3E3E3]'
                        }`}
                        title={chat.title}
                      >
                        <div className="flex items-center gap-2.5 min-w-0 pr-1">
                          <MdChatBubbleOutline
                            size={14}
                            className={`shrink-0 ${
                              isActive
                                ? 'text-[#8AB4F8]'
                                : 'text-[#8E918F] group-hover:text-[#C4C7C5]'
                            }`}
                          />
                          <span className="truncate max-w-[145px] leading-snug">
                            {chat.title}
                          </span>
                        </div>

                        <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0 ml-1">
                          {onRenameChat && (
                            <button
                              type="button"
                              onClick={(e) => handleStartRename(e, chat)}
                              className="p-1 rounded text-[#8E918F] hover:text-[#8AB4F8] hover:bg-[#282A2C] transition-all cursor-pointer"
                              title="Rename chat"
                              aria-label={`Rename ${chat.title}`}
                            >
                              <MdEdit size={13} />
                            </button>
                          )}

                          {onDeleteChat && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeletingChat(chat);
                              }}
                              className="p-1 rounded text-[#8E918F] hover:text-[#EA4335] hover:bg-[#282A2C] transition-all cursor-pointer"
                              title="Delete chat"
                              aria-label={`Delete ${chat.title}`}
                            >
                              <MdDelete size={14} />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="px-3.5 py-3 text-center rounded-2xl border border-dashed border-[#282A2C]/60 bg-[#1E1F20]/30 space-y-1">
                  <p className="text-[11px] text-[#8E918F]">No chat history yet</p>
                  <button
                    type="button"
                    onClick={onNewChat}
                    className="text-[11px] text-[#8AB4F8] hover:underline cursor-pointer font-medium"
                  >
                    Start a verification
                  </button>
                </div>
              )}
            </div>

            {/* Workspace Navigation Items */}
            <div className="space-y-1">
              <div className="text-[11px] font-medium px-3.5 pt-2 pb-1 text-[#8E918F]">
                Workspace
              </div>
              <div className="space-y-0.5">
                {workspaceNavItems.map((item) => {
                  const isCurrent = currentRoute.startsWith(item.route);
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => onNavigate(item.route)}
                      className={`flex items-center gap-3 w-full py-2 px-3.5 rounded-full text-xs transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-[#282A2C] text-[#8AB4F8] font-medium'
                          : 'text-[#C4C7C5] hover:bg-[#1E1F20] hover:text-[#E3E3E3]'
                      }`}
                      title={item.label}
                    >
                      <Icon size={18} className="shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </>
        ) : (
          /* COLLAPSED VIEW: Clean Centered Icon Rail */
          <div className="space-y-2 pt-2">
            {workspaceNavItems.map((item) => {
              const isCurrent = currentRoute.startsWith(item.route);
              const Icon = item.icon;
              return (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => onNavigate(item.route)}
                  className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors mx-auto cursor-pointer ${
                    isCurrent
                      ? 'bg-[#282A2C] text-[#8AB4F8]'
                      : 'text-[#8E918F] hover:text-[#E3E3E3] hover:bg-[#1E1F20]'
                  }`}
                  title={item.label}
                >
                  <Icon size={20} />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Bottom Section: Connection Status + User Account */}
      <div className="p-3 border-t border-[#1E1F20] space-y-2">
        {!collapsed ? (
          /* Expanded Bottom */
          <>
            <div className="flex items-center justify-between px-2 text-xs">
              <div className="flex items-center gap-2 text-[#8E918F]">
                <span
                  className={`w-2 h-2 rounded-full shrink-0 ${
                    isHybridOnline ? 'bg-[#34A853]' : 'bg-[#FBBC04]'
                  }`}
                />
                <span>Online · Hybrid</span>
              </div>
              {onToggleHybrid && (
                <button
                  type="button"
                  onClick={onToggleHybrid}
                  className="text-xs text-[#8AB4F8] hover:underline cursor-pointer"
                >
                  Toggle
                </button>
              )}
            </div>

            <div className="grid grid-cols-[32px_minmax(0,1fr)_32px] items-center gap-2 rounded-2xl px-1.5 py-1.5 transition-colors hover:bg-[#1E1F20]">
              <div className="w-8 h-8 rounded-full bg-[#7C4DFF] text-white flex items-center justify-center font-medium text-xs shrink-0">
                {initial}
              </div>
              <div className="min-w-0 text-left">
                <div className="truncate text-xs font-medium text-[#E3E3E3]">
                  {userName}
                </div>
                <div className="truncate text-[11px] text-[#8E918F]">
                  {userEmail}
                </div>
              </div>
              {user && onSignOut ? (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="flex h-8 w-8 items-center justify-center justify-self-end rounded-lg border border-transparent text-[#8E918F] transition-colors hover:border-[#3C4043] hover:bg-[#282A2C] hover:text-[#EA4335]"
                  title="Sign out"
                  aria-label="Sign out"
                >
                  <MdLogout size={16} />
                </button>
              ) : !user && onSignIn ? (
                <button
                  type="button"
                  onClick={onSignIn}
                  className="flex h-8 w-8 items-center justify-center justify-self-end rounded-lg border border-transparent text-[#8AB4F8] transition-colors hover:border-[#3C4043] hover:bg-[#282A2C] hover:text-white"
                  title="Sign in with Google"
                  aria-label="Sign in with Google"
                >
                  <MdLogin size={16} />
                </button>
              ) : (
                <div />
              )}
            </div>
          </>
        ) : (
          /* Collapsed Bottom: Clean Centered Avatar and Sign-in/Sign-out */
          <div className="flex flex-col items-center gap-2">
            <div
              className="w-9 h-9 rounded-full bg-[#7C4DFF] text-white flex items-center justify-center font-medium text-xs cursor-pointer hover:ring-2 hover:ring-[#4285F4]/40 transition-all shadow"
              title={`${userName} (${userEmail})`}
            >
              {initial}
            </div>

            {user && onSignOut ? (
              <button
                type="button"
                onClick={onSignOut}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8E918F] transition-colors hover:bg-[#1E1F20] hover:text-[#EA4335]"
                title="Sign out"
              >
                <MdLogout size={17} />
              </button>
            ) : !user && onSignIn ? (
              <button
                type="button"
                onClick={onSignIn}
                className="flex h-9 w-9 items-center justify-center rounded-xl text-[#8AB4F8] transition-colors hover:bg-[#1E1F20] hover:text-white"
                title="Sign in with Google"
              >
                <MdLogin size={17} />
              </button>
            ) : null}
          </div>
        )}
      </div>
      {!collapsed && (
        <button
          type="button"
          onPointerDown={(event) => {
            event.preventDefault();
            setResizing(true);
          }}
          className={`absolute right-[-3px] top-0 h-full w-[6px] cursor-col-resize border-0 bg-transparent p-0 outline-none ${
            resizing ? 'bg-[#4285F4]/30' : 'hover:bg-[#4285F4]/20'
          }`}
          title="Resize sidebar"
          aria-label="Resize sidebar"
        />
      )}

      {/* Delete Chat Confirmation Modal */}
      <ConfirmModal
        isOpen={Boolean(deletingChat)}
        title="Delete Chat"
        description={`Are you sure you want to delete "${deletingChat?.title || 'this chat'}"? This action cannot be undone.`}
        confirmLabel="Delete"
        cancelLabel="Cancel"
        isDestructive={true}
        onConfirm={() => {
          if (deletingChat && onDeleteChat) {
            onDeleteChat(deletingChat.id);
          }
          setDeletingChat(null);
        }}
        onClose={() => setDeletingChat(null)}
      />
    </aside>
  );
}

import React, { useState } from 'react';
import {
  MdAdd,
  MdMenu,
  MdDashboard,
  MdTrendingUp,
  MdHistory,
  MdSettings,
  MdDelete,
  MdChatBubbleOutline,
} from 'react-icons/md';
import { VerdictLogo } from './VerdictLogo';
import type { Chat } from '@verdict/core';

interface ChatSidebarProps {
  chats: Chat[];
  activeChatId?: string;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  onDeleteChat?: (chatId: string) => void;
  onNavigate: (route: string) => void;
  currentRoute?: string;
}

export function ChatSidebar({
  chats,
  activeChatId,
  onSelectChat,
  onNewChat,
  onDeleteChat,
  onNavigate,
  currentRoute = '/app',
}: ChatSidebarProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={`h-screen flex flex-col justify-between transition-all duration-200 z-30 select-none ${
        collapsed ? 'w-[68px]' : 'w-[280px]'
      }`}
      style={{
        backgroundColor: 'var(--v-surface)',
        borderRight: '1px solid var(--v-outline)15',
      }}
    >
      {/* Top Header */}
      <div className="p-3">
        <div className="flex items-center justify-between mb-4 px-2">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="p-2 rounded-full hover:bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] transition-colors"
            title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label="Toggle navigation"
          >
            <MdMenu size={22} />
          </button>

          {!collapsed && (
            <div
              className="flex items-center gap-2 cursor-pointer"
              onClick={() => onNavigate('/')}
            >
              <VerdictLogo size={24} />
              <span className="font-semibold text-base gradient-text tracking-tight">
                Verdict
              </span>
            </div>
          )}
        </div>

        {/* New Chat Button */}
        <button
          onClick={onNewChat}
          className={`flex items-center gap-3 w-full py-2.5 px-3 rounded-full transition-colors text-sm font-medium ${
            collapsed ? 'justify-center' : ''
          }`}
          style={{
            backgroundColor: 'var(--v-surface-high)',
            color: 'var(--v-text-primary)',
          }}
          title="New Chat"
        >
          <MdAdd size={20} />
          {!collapsed && <span>New Chat</span>}
        </button>
      </div>

      {/* Middle: Recent Chats List */}
      <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
        {!collapsed && chats.length > 0 && (
          <div className="text-xs font-semibold px-3 py-2 text-[var(--v-text-muted)] uppercase tracking-wider">
            Recent
          </div>
        )}

        {chats.map((chat) => {
          const isActive = chat.id === activeChatId;
          return (
            <div
              key={chat.id}
              onClick={() => onSelectChat(chat.id)}
              className={`group flex items-center justify-between px-3 py-2 rounded-xl cursor-pointer text-sm transition-colors ${
                isActive
                  ? 'bg-[var(--v-surface-highest)] text-[var(--v-text-primary)] font-medium'
                  : 'text-[var(--v-text-secondary)] hover:bg-[var(--v-surface-high)] hover:text-[var(--v-text-primary)]'
              } ${collapsed ? 'justify-center' : ''}`}
              title={chat.title}
            >
              <div className="flex items-center gap-2.5 truncate">
                <MdChatBubbleOutline size={18} className="shrink-0 opacity-70" />
                {!collapsed && <span className="truncate">{chat.title}</span>}
              </div>

              {!collapsed && onDeleteChat && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteChat(chat.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 p-1 rounded hover:text-[var(--v-red)] transition-opacity"
                  title="Delete chat"
                >
                  <MdDelete size={16} />
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Bottom Navigation Links */}
      <div className="p-3 border-t border-[var(--v-outline)]15 space-y-1">
        {[
          { label: 'Boards', icon: MdDashboard, route: '/boards' },
          { label: 'Trending', icon: MdTrendingUp, route: '/trending' },
          { label: 'History', icon: MdHistory, route: '/history' },
          { label: 'Settings', icon: MdSettings, route: '/settings' },
        ].map((item) => {
          const isCurrent = currentRoute === item.route;
          const Icon = item.icon;
          return (
            <button
              key={item.route}
              type="button"
              onClick={() => onNavigate(item.route)}
              className={`flex items-center gap-3 w-full py-2 px-3 rounded-xl text-sm transition-colors ${
                isCurrent
                  ? 'bg-[var(--v-surface-high)] text-[var(--v-blue)] font-medium'
                  : 'text-[var(--v-text-secondary)] hover:bg-[var(--v-surface-high)] hover:text-[var(--v-text-primary)]'
              } ${collapsed ? 'justify-center' : ''}`}
              title={item.label}
            >
              <Icon size={20} className="shrink-0" />
              {!collapsed && <span>{item.label}</span>}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

import React, { useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ChatSidebar } from '@verdict/ui';
import {
  subscribeRecentChats,
  deleteChat,
  type Chat,
} from '@verdict/core';
import { NewChatPage } from './NewChatPage';
import { ChatPage } from './ChatPage';
import { BoardsPage } from './BoardsPage';
import { BoardDetailPage } from './BoardDetailPage';
import { HistoryPage } from './HistoryPage';
import { TrendingPage } from './TrendingPage';
import { SettingsPage } from './SettingsPage';

export function AppShell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [chats, setChats] = useState<Chat[]>([]);

  // Determine active chat ID from path
  const chatMatch = location.pathname.match(/\/app\/chat\/([^/]+)/);
  const activeChatId = chatMatch ? chatMatch[1] : undefined;

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeRecentChats(user.uid, (recent) => {
      setChats(recent);
    });
    return unsubscribe;
  }, [user]);

  const handleSelectChat = (chatId: string) => {
    navigate(`/app/chat/${chatId}`);
  };

  const handleNewChat = () => {
    navigate('/app');
  };

  const handleDeleteChat = async (chatId: string) => {
    if (!user) return;
    try {
      await deleteChat(user.uid, chatId);
      if (activeChatId === chatId) {
        navigate('/app');
      }
    } catch (err) {
      console.error('Failed to delete chat:', err);
    }
  };

  const handleNavigate = (route: string) => {
    navigate(route);
  };

  return (
    <div
      className="flex h-screen w-screen overflow-hidden"
      style={{ backgroundColor: 'var(--v-bg)' }}
    >
      {/* Collapsible Gemini-style Rail */}
      <ChatSidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onNavigate={handleNavigate}
        currentRoute={location.pathname}
      />

      {/* Main Conversation Stream / App View */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        <Routes>
          <Route index element={<NewChatPage />} />
          <Route path="chat/:id" element={<ChatPage />} />
          <Route path="boards" element={<BoardsPage />} />
          <Route path="boards/:id" element={<BoardDetailPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="trending" element={<TrendingPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}

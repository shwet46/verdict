import React, { useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ChatSidebar } from '@verdict/ui';
import {
  subscribeRecentChats,
  deleteChat,
  signOut,
  type Chat,
} from '@verdict/core';
import { NewChatPage } from './NewChatPage';
import { ChatPage } from './ChatPage';
import { BoardsPage } from './BoardsPage';
import { BoardDetailPage } from './BoardDetailPage';
import { HistoryPage } from './HistoryPage';
import { TrendingPage } from './TrendingPage';
import { SettingsPage } from './SettingsPage';
import { ChromeExtensionPage } from './ChromeExtensionPage';
import { TestSuitePage } from './TestSuitePage';

const DEMO_RECENT_CHATS: Chat[] = [
  {
    id: 'demo-huggie',
    title: 'Hypoallergenic 12mm gold huggie h...',
    createdAt: new Date(),
    updatedAt: new Date(),
    requirements: [],
  },
  {
    id: 'demo-sneakers',
    title: 'Wide-toe trail sneakers with Vibram ...',
    createdAt: new Date(),
    updatedAt: new Date(),
    requirements: [],
  },
  {
    id: 'demo-spf',
    title: 'Fragrance-free 100% mineral SPF 50',
    createdAt: new Date(),
    updatedAt: new Date(),
    requirements: [],
  },
  {
    id: 'demo-keyboard',
    title: '75% CNC aluminum QMK/VIA mech...',
    createdAt: new Date(),
    updatedAt: new Date(),
    requirements: [],
  },
];

export function AppShell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [chats, setChats] = useState<Chat[]>(user ? [] : DEMO_RECENT_CHATS);
  const [isHybridOnline, setIsHybridOnline] = useState(true);

  // Determine active chat ID from path
  const chatMatch = location.pathname.match(/\/app\/chat\/([^/]+)/);
  const activeChatId = chatMatch ? chatMatch[1] : undefined;

  useEffect(() => {
    if (!user) {
      setChats(DEMO_RECENT_CHATS);
      return;
    }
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
    if (user) {
      try {
        await deleteChat(user.uid, chatId);
      } catch (err) {
        console.error('Failed to delete chat:', err);
      }
    } else {
      setChats((prev) => prev.filter((c) => c.id !== chatId));
    }
    if (activeChatId === chatId) {
      navigate('/app');
    }
  };

  const handleNavigate = (route: string) => {
    navigate(route);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (err) {
      console.warn('Sign out:', err);
    }
    navigate('/');
  };

  const handleToggleHybrid = () => {
    setIsHybridOnline((prev) => !prev);
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-[#131314]">
      {/* Collapsible Gemini-style Sidebar */}
      <ChatSidebar
        chats={chats}
        activeChatId={activeChatId}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        onNavigate={handleNavigate}
        currentRoute={location.pathname}
        user={user}
        onSignOut={handleSignOut}
        onToggleHybrid={handleToggleHybrid}
        isHybridOnline={isHybridOnline}
      />

      {/* Main Conversation Stream / App View */}
      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-[#131314]">
        <Routes>
          <Route index element={<NewChatPage />} />
          <Route path="chat/:id" element={<ChatPage />} />
          <Route path="boards" element={<BoardsPage />} />
          <Route path="boards/:id" element={<BoardDetailPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="trending" element={<TrendingPage />} />
          <Route path="extension" element={<ChromeExtensionPage />} />
          <Route path="test-suite" element={<TestSuitePage />} />
          <Route path="preferences" element={<SettingsPage />} />
          <Route path="settings" element={<SettingsPage />} />
        </Routes>
      </main>
    </div>
  );
}

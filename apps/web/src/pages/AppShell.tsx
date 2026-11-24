import React, { useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ChatSidebar } from '@verdict/ui';
import {
  subscribeRecentChats,
  deleteChat,
  getLocalChats,
  deleteLocalChat,
  syncLocalChatsToFirestore,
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

export function AppShell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [chats, setChats] = useState<Chat[]>(() => getLocalChats());
  const [isHybridOnline, setIsHybridOnline] = useState(true);

  const chatMatch = location.pathname.match(/\/app\/chat\/([^/]+)/);
  const activeChatId = chatMatch ? chatMatch[1] : undefined;

  const loadLocalChats = () => {
    setChats(getLocalChats());
  };

  useEffect(() => {
    if (!user) {
      loadLocalChats();
      const handleUpdate = () => loadLocalChats();
      window.addEventListener('verdict_chats_updated', handleUpdate);
      return () => window.removeEventListener('verdict_chats_updated', handleUpdate);
    } else {
      loadLocalChats();

      syncLocalChatsToFirestore(user.uid).catch((e) =>
        console.warn('Background sync to Firestore failed:', e),
      );

      const unsubscribe = subscribeRecentChats(user.uid, (recent) => {
        const local = getLocalChats().filter((lc) => !recent.some((rc) => rc.id === lc.id));
        setChats([...recent, ...local]);
      });

      const handleUpdate = () => {
        const local = getLocalChats();
        setChats((prev) => {
          const map = new Map<string, Chat>();
          [...local, ...prev].forEach((c) => map.set(c.id, c));
          return Array.from(map.values());
        });
      };
      window.addEventListener('verdict_chats_updated', handleUpdate);

      return () => {
        unsubscribe();
        window.removeEventListener('verdict_chats_updated', handleUpdate);
      };
    }
  }, [user]);

  const handleSelectChat = (chatId: string) => {
    navigate(`/app/chat/${chatId}`);
  };

  const handleNewChat = () => {
    navigate('/app');
  };

  const handleDeleteChat = async (chatId: string) => {
    deleteLocalChat(chatId);
    setChats((prev) => prev.filter((c) => c.id !== chatId));

    if (user) {
      try {
        await deleteChat(user.uid, chatId);
      } catch (err) {
        console.error('Failed to delete chat from Firestore:', err);
      }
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

      <main className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-[#131314]">
        <Routes>
          <Route path="/" element={<NewChatPage />} />
          <Route path="/chat/:id" element={<ChatPage />} />
          <Route path="/boards" element={<BoardsPage />} />
          <Route path="/boards/:id" element={<BoardDetailPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/trending" element={<TrendingPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/extension" element={<ChromeExtensionPage />} />
          <Route path="/test-suite" element={<TestSuitePage />} />
        </Routes>
      </main>
    </div>
  );
}

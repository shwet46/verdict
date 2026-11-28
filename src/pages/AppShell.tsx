import React, { useEffect, useState } from 'react';
import { Routes, Route, useNavigate, useLocation } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ChatSidebar, PreferencesModal } from '@verdict/ui';
import {
  subscribeRecentChats,
  deleteChat,
  updateChat,
  getLocalChats,
  deleteLocalChat,
  updateLocalChatTitle,
  syncLocalChatsToFirestore,
  signInWithGoogle,
  signOut,
  formatAuthError,
  userDoc,
  getDoc,
  setDoc,
  type Chat,
} from '@verdict/core';
import { NewChatPage } from './NewChatPage';
import { ChatPage } from './ChatPage';
import { BoardsPage } from './BoardsPage';
import { BoardDetailPage } from './BoardDetailPage';
import { HistoryPage } from './HistoryPage';
import { TrendingPage } from './TrendingPage';
import { SettingsPage } from './SettingsPage';
import { TestSuitePage } from './TestSuitePage';

export function AppShell() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [chats, setChats] = useState<Chat[]>(() => getLocalChats());
  const [isHybridOnline, setIsHybridOnline] = useState(true);
  const [showPreferencesModal, setShowPreferencesModal] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const chatMatch = location.pathname.match(/\/app\/chat\/([^/]+)/);
  const activeChatId = chatMatch ? chatMatch[1] : undefined;

  const loadLocalChats = () => {
    setChats(getLocalChats());
  };

  // Check if new user needs preference onboarding
  useEffect(() => {
    const isConfiguredLocally = localStorage.getItem('verdict_preferences_configured');
    if (isConfiguredLocally) return;

    if (user) {
      getDoc(userDoc(user.uid))
        .then((snap) => {
          if (snap.exists() && snap.data()?.preferencesConfigured) {
            localStorage.setItem('verdict_preferences_configured', 'true');
          } else {
            setShowPreferencesModal(true);
          }
        })
        .catch(() => {
          setShowPreferencesModal(true);
        });
    } else {
      setShowPreferencesModal(true);
    }
  }, [user]);

  const handleSavePreferences = async (prefs: {
    interests: string[];
    preferences: string[];
    currency: string;
    budgetMax: number;
  }) => {
    const profile = {
      ...prefs,
      preferencesConfigured: true,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem('verdict_user_profile', JSON.stringify(profile));
    localStorage.setItem('verdict_preferences_configured', 'true');
    window.dispatchEvent(new CustomEvent('verdict_profile_updated', { detail: profile }));

    if (user) {
      try {
        await setDoc(
          userDoc(user.uid),
          {
            ...prefs,
            preferencesConfigured: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (err) {
        console.warn('Failed to save preferences to Firestore:', err);
      }
    }

    setShowPreferencesModal(false);
  };

  const handleSkipPreferences = () => {
    localStorage.setItem('verdict_preferences_configured', 'true');
    setShowPreferencesModal(false);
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

  const handleRenameChat = async (chatId: string, newTitle: string) => {
    updateLocalChatTitle(chatId, newTitle);
    setChats((prev) =>
      prev.map((c) => (c.id === chatId ? { ...c, title: newTitle } : c)),
    );

    if (user) {
      try {
        await updateChat(user.uid, chatId, { title: newTitle });
      } catch (err) {
        console.error('Failed to rename chat in Firestore:', err);
      }
    }
  };

  const handleNavigate = (route: string) => {
    navigate(route);
  };

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg = formatAuthError(err);
      setAuthError(msg);
      console.warn('Sign in failed:', err);
    }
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
        onRenameChat={handleRenameChat}
        onNavigate={handleNavigate}
        currentRoute={location.pathname}
        user={user}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onToggleHybrid={handleToggleHybrid}
        isHybridOnline={isHybridOnline}
      />

      <main className="relative flex-1 flex flex-col min-w-0 h-screen overflow-hidden bg-[#131314]">
        {authError && (
          <div className="mx-4 mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#EA4335]/40 bg-[#EA4335]/10 px-4 py-2.5 text-xs text-[#F28B82]">
            <span>{authError}</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="shrink-0 text-[#F28B82] hover:text-white cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}
        <Routes>
          <Route path="/" element={<NewChatPage />} />
          <Route path="/chat/:id" element={<ChatPage />} />
          <Route path="/boards" element={<BoardsPage />} />
          <Route path="/boards/:id" element={<BoardDetailPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/trending" element={<TrendingPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/test-suite" element={<TestSuitePage />} />
        </Routes>
      </main>

      {/* New User Onboarding Preferences Modal (Skippable) */}
      <PreferencesModal
        isOpen={showPreferencesModal}
        onSave={handleSavePreferences}
        onSkip={handleSkipPreferences}
        onClose={handleSkipPreferences}
      />
    </div>
  );
}

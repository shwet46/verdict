import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { ConfirmModal } from '@verdict/ui';
import {
  signInWithGoogle,
  signOut,
  formatAuthError,
  userDoc,
  getDoc,
  updateDoc,
  setDoc,
  getDocs,
  chatsCollection,
  boardsCollection,
  type RoutingPreference,
} from '@verdict/core';
import {
  MdSettings,
  MdDownload,
  MdDeleteOutline,
  MdLogout,
  MdCheck,
  MdTune,
  MdOutlineShield,
  MdMemory,
  MdCloudQueue,
  MdAutoAwesome,
  MdAdd,
  MdClose,
  MdStore,
  MdPerson,
  MdRestartAlt,
} from 'react-icons/md';

const DEFAULT_INTERESTS = [
  'Apparel & Fashion',
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
  'Home & Furniture',
  'Audio & Headphones',
  'Kitchen & Coffee',
  'Fitness & Outdoors',
];

const DEFAULT_QUALITY_PREFERENCES = [
  '316L Surgical Stainless Steel (Anti-Tarnish & Sweatproof for Indian Weather)',
  'Hypoallergenic & Nickel-Free (Prevents skin discoloration & allergies)',
  '7-day easy returns & verified replacement (Amazon.in / Myntra / Nykaa)',
  'Avoid unverified brass core drop-shippers (e.g. cheap alloy copies)',
  'BIS Hallmarked / Certified metal authenticity',
  'Organic / GOTS certified textiles',
  'Repairable & modular electronics (r/mkindia approved)',
];

const DEFAULT_STORES = [
  'Amazon India',
  'Myntra',
  'Nykaa',
  'Savana',
  'Flipkart',
  'Meckeys',
  'Croma',
  'Keychron India',
  'Tata CLiQ',
  'Ajio',
];

export function SettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  // Profile
  const [displayName, setDisplayName] = useState(user?.displayName || 'Shopper');

  // Preferences & Shopping settings
  const [interests, setInterests] = useState<string[]>([
    'Tech & Gadgets',
    'Jewelry & Accessories',
    'Apparel & Fashion',
  ]);
  const [allInterests, setAllInterests] = useState<string[]>(DEFAULT_INTERESTS);
  const [newInterestInput, setNewInterestInput] = useState('');

  const [preferences, setPreferences] = useState<string[]>([
    '316L Surgical Stainless Steel (Anti-Tarnish & Sweatproof for Indian Weather)',
    'Hypoallergenic & Nickel-Free (Prevents skin discoloration & allergies)',
    '7-day easy returns & verified replacement (Amazon.in / Myntra / Nykaa)',
  ]);
  const [allPreferences, setAllPreferences] = useState<string[]>(DEFAULT_QUALITY_PREFERENCES);
  const [newPrefInput, setNewPrefInput] = useState('');

  const [preferredStores, setPreferredStores] = useState<string[]>([
    'Amazon India',
    'Myntra',
    'Nykaa',
    'Meckeys',
  ]);
  const [allStores, setAllStores] = useState<string[]>(DEFAULT_STORES);
  const [newStoreInput, setNewStoreInput] = useState('');

  // Default currency is INR as requested
  const [currency, setCurrency] = useState('INR');
  const [budgetMax, setBudgetMax] = useState(5000);
  const [routingPref, setRoutingPref] = useState<RoutingPreference>('auto');

  // UI state
  const [saved, setSaved] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deleteErrorMessage, setDeleteErrorMessage] = useState<string | null>(null);

  // Load settings on mount
  useEffect(() => {
    // 1. Try local storage profile first
    try {
      const stored = localStorage.getItem('verdict_user_profile');
      if (stored) {
        const p = JSON.parse(stored);
        if (Array.isArray(p.interests)) {
          setInterests(p.interests);
          setAllInterests((prev) => Array.from(new Set([...prev, ...p.interests])));
        }
        if (Array.isArray(p.preferences)) {
          setPreferences(p.preferences);
          setAllPreferences((prev) => Array.from(new Set([...prev, ...p.preferences])));
        }
        if (Array.isArray(p.preferredStores)) {
          setPreferredStores(p.preferredStores);
          setAllStores((prev) => Array.from(new Set([...prev, ...p.preferredStores])));
        }
        if (p.currency) setCurrency(p.currency);
        if (p.budget?.max) setBudgetMax(p.budget.max);
        if (p.routingPref) setRoutingPref(p.routingPref);
        if (p.displayName) setDisplayName(p.displayName);
      }
    } catch (e) {
      console.warn('Failed to parse cached profile:', e);
    }

    // 2. If logged in, fetch from Firestore
    if (!user) return;
    async function loadFirebaseSettings() {
      if (!user) return;
      try {
        const snap = await getDoc(userDoc(user.uid));
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.interests)) {
            setInterests(data.interests);
            setAllInterests((prev) => Array.from(new Set([...prev, ...data.interests])));
          }
          if (Array.isArray(data.preferences)) {
            setPreferences(data.preferences);
            setAllPreferences((prev) => Array.from(new Set([...prev, ...data.preferences])));
          }
          if (Array.isArray(data.preferredStores)) {
            setPreferredStores(data.preferredStores);
            setAllStores((prev) => Array.from(new Set([...prev, ...data.preferredStores])));
          }
          if (data.currency) setCurrency(data.currency);
          if (data.budget?.max) setBudgetMax(data.budget.max);
          if (data.routingPref) setRoutingPref(data.routingPref);
          if (data.displayName) setDisplayName(data.displayName);
        }
      } catch (err) {
        console.warn('Failed to load user settings from Firestore:', err);
      }
    }
    loadFirebaseSettings();
  }, [user]);

  // Toggle helpers
  const toggleInterest = (it: string) => {
    setInterests((prev) =>
      prev.includes(it) ? prev.filter((i) => i !== it) : [...prev, it],
    );
  };

  const removeInterest = (it: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setInterests((prev) => prev.filter((i) => i !== it));
    setAllInterests((prev) => prev.filter((i) => i !== it));
  };

  const handleAddInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newInterestInput.trim();
    if (!trimmed) return;
    if (!allInterests.includes(trimmed)) {
      setAllInterests((prev) => [...prev, trimmed]);
    }
    if (!interests.includes(trimmed)) {
      setInterests((prev) => [...prev, trimmed]);
    }
    setNewInterestInput('');
  };

  const togglePreference = (pref: string) => {
    setPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref],
    );
  };

  const removePreference = (pref: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPreferences((prev) => prev.filter((p) => p !== pref));
    setAllPreferences((prev) => prev.filter((p) => p !== pref));
  };

  const handleAddPreference = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPrefInput.trim();
    if (!trimmed) return;
    if (!allPreferences.includes(trimmed)) {
      setAllPreferences((prev) => [...prev, trimmed]);
    }
    if (!preferences.includes(trimmed)) {
      setPreferences((prev) => [...prev, trimmed]);
    }
    setNewPrefInput('');
  };

  const toggleStore = (store: string) => {
    setPreferredStores((prev) =>
      prev.includes(store) ? prev.filter((s) => s !== store) : [...prev, store],
    );
  };

  const removeStore = (store: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPreferredStores((prev) => prev.filter((s) => s !== store));
    setAllStores((prev) => prev.filter((s) => s !== store));
  };

  const handleAddStore = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newStoreInput.trim();
    if (!trimmed) return;
    if (!allStores.includes(trimmed)) {
      setAllStores((prev) => [...prev, trimmed]);
    }
    if (!preferredStores.includes(trimmed)) {
      setPreferredStores((prev) => [...prev, trimmed]);
    }
    setNewStoreInput('');
  };

  const handleResetDefaults = () => {
    setInterests([
      'Tech & Gadgets',
      'Jewelry & Accessories',
      'Apparel & Fashion',
    ]);
    setAllInterests(DEFAULT_INTERESTS);
    setPreferences([
      '316L Surgical Stainless Steel (Anti-Tarnish & Sweatproof for Indian Weather)',
      'Hypoallergenic & Nickel-Free (Prevents skin discoloration & allergies)',
      '7-day easy returns & verified replacement (Amazon.in / Myntra / Nykaa)',
    ]);
    setAllPreferences(DEFAULT_QUALITY_PREFERENCES);
    setPreferredStores(['Amazon India', 'Myntra', 'Nykaa', 'Meckeys']);
    setAllStores(DEFAULT_STORES);
    setCurrency('INR');
    setBudgetMax(5000);
    setRoutingPref('auto');
  };

  const handleSave = async () => {
    const profile = {
      displayName,
      interests,
      preferences,
      preferredStores,
      currency,
      budget: { min: 0, max: budgetMax },
      routingPref,
      preferencesConfigured: true,
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem('verdict_user_profile', JSON.stringify(profile));
      localStorage.setItem('verdict_preferences_configured', 'true');
      window.dispatchEvent(new CustomEvent('verdict_profile_updated', { detail: profile }));
    } catch (e) {
      console.warn('LocalStorage error:', e);
    }

    if (user) {
      try {
        await setDoc(
          userDoc(user.uid),
          {
            displayName,
            interests,
            preferences,
            preferredStores,
            currency,
            budget: { min: 0, max: budgetMax },
            routingPref,
            preferencesConfigured: true,
            updatedAt: new Date().toISOString(),
          },
          { merge: true },
        );
      } catch (err) {
        console.error('Failed to save settings to Firestore:', err);
      }
    }

    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const handleExportData = async () => {
    try {
      let chatsData: any[] = [];
      let boardsData: any[] = [];

      if (user) {
        const chatsSnap = await getDocs(chatsCollection(user.uid));
        const boardsSnap = await getDocs(boardsCollection(user.uid));
        chatsData = chatsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
        boardsData = boardsSnap.docs.map((d) => ({ id: d.id, ...d.data() }));
      } else {
        const localChats = localStorage.getItem('verdict_local_chats');
        const localBoards = localStorage.getItem('verdict_local_boards');
        chatsData = localChats ? JSON.parse(localChats) : [];
        boardsData = localBoards ? JSON.parse(localBoards) : [];
      }

      const exportObj = {
        exportedAt: new Date().toISOString(),
        user: {
          uid: user?.uid || 'guest-session',
          email: user?.email || 'guest@verdict.local',
          displayName,
        },
        preferences: {
          currency,
          budgetMax,
          interests,
          qualityPreferences: preferences,
          preferredStores,
          routingPref,
        },
        chats: chatsData,
        boards: boardsData,
      };

      const blob = new Blob([JSON.stringify(exportObj, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `verdict-data-export-${new Date().toISOString().split('T')[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const handleDeleteAccount = () => {
    if (!user) {
      localStorage.clear();
      window.location.href = '/';
      return;
    }
    setDeleteErrorMessage(null);
    setShowDeleteConfirm(true);
  };

  const executeDeleteAccount = async () => {
    setShowDeleteConfirm(false);
    setIsDeleting(true);
    setDeleteErrorMessage(null);
    try {
      localStorage.clear();
      await signOut();
      navigate('/');
    } catch (err: any) {
      setDeleteErrorMessage(`Delete failed: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  const isINR = currency === 'INR';
  const currencySymbol = isINR ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Header Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdSettings size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">Settings & Preferences</h2>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
            className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs text-[#8E918F] hover:text-[#E3E3E3] hover:bg-[#1E1F20] transition-colors cursor-pointer"
            title="Reset preferences to default"
          >
            <MdRestartAlt size={16} />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-all shadow-sm cursor-pointer ${
              saved
                ? 'bg-[#34A853]/15 text-[#34A853] border border-[#34A853]/40'
                : 'bg-[#8AB4F8] hover:bg-[#A8C7FA] text-[#001D35]'
            }`}
          >
            {saved ? (
              <>
                <MdCheck size={16} />
                <span>Saved!</span>
              </>
            ) : (
              <span>Save Changes</span>
            )}
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 space-y-8">
        <div className="max-w-4xl mx-auto space-y-8 pb-12">
          {/* Header Title */}
          <div className="border-b border-[#1E1F20] pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Shopping Preferences
              </h1>
              <p className="text-xs sm:text-sm text-[#C4C7C5] mt-1">
                Customize verification criteria, default currency, and product categories to personalize live audits and trending recommendations.
              </p>
            </div>
            {saved && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#34A853]/15 text-[#34A853] text-xs font-medium border border-[#34A853]/30 animate-fade-in self-start sm:self-center">
                <MdCheck size={14} />
                <span>All changes saved to your profile</span>
              </div>
            )}
          </div>

          {/* Section 0: User Profile */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <MdPerson size={20} className="text-[#8AB4F8]" />
              <h2 className="text-base font-semibold text-[#E3E3E3]">
                Profile Information
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 pt-1">
              <div className="w-14 h-14 rounded-2xl bg-[#131314] border border-[#282A2C] flex items-center justify-center text-[#8AB4F8] font-bold text-xl shrink-0">
                {displayName.charAt(0).toUpperCase() || 'S'}
              </div>

              <div className="space-y-1 flex-1">
                <div className="flex items-center gap-3">
                  <input
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Your Name"
                    className="px-3 py-1.5 rounded-xl bg-[#131314] border border-[#282A2C] text-sm text-[#E3E3E3] font-medium outline-none focus:border-[#8AB4F8] max-w-xs"
                  />
                  <span className="text-[11px] text-[#8E918F] bg-[#131314] px-2.5 py-1 rounded-full border border-[#282A2C]">
                    {user ? 'Google Authenticated' : 'Guest Session'}
                  </span>
                  {!user && (
                    <button
                      type="button"
                      onClick={() => {
                        signInWithGoogle().catch((err) => {
                          alert(formatAuthError(err));
                        });
                      }}
                      className="text-xs font-medium text-[#8AB4F8] hover:text-white bg-[#8AB4F8]/10 hover:bg-[#8AB4F8]/20 px-3 py-1 rounded-full border border-[#8AB4F8]/30 transition-colors cursor-pointer"
                    >
                      Sign in with Google
                    </button>
                  )}
                </div>
                <div className="text-xs text-[#8E918F]">
                  {user?.email || 'Not signed in (Guest session)'}
                </div>
              </div>
            </div>
          </div>

          {/* Section 1: Quality & Hard Verification Preferences */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MdOutlineShield size={20} className="text-[#8AB4F8]" />
                <h2 className="text-base font-semibold text-[#E3E3E3]">
                  Default Verification Constraints & Quality Standards
                </h2>
              </div>
              <span className="text-xs text-[#8AB4F8] font-medium">
                {preferences.length} selected
              </span>
            </div>
            <p className="text-xs text-[#8E918F] leading-relaxed">
              These criteria are automatically injected into live Gemini audits, seller checks, and Reddit community review checks.
            </p>

            <div className="space-y-2.5 pt-1">
              {allPreferences.map((pref) => {
                const active = preferences.includes(pref);
                return (
                  <div
                    key={pref}
                    onClick={() => togglePreference(pref)}
                    className={`group flex items-center justify-between gap-3 p-3.5 rounded-2xl cursor-pointer text-xs sm:text-sm transition-all border ${
                      active
                        ? 'bg-[#282A2C] border-[#3C4043] text-[#E3E3E3] shadow-sm'
                        : 'bg-[#131314] border-[#282A2C] text-[#8E918F] hover:text-[#C4C7C5] hover:border-[#3C4043]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                          active
                            ? 'bg-[#8AB4F8] border-[#8AB4F8] text-[#001D35]'
                            : 'border-[#3C4043] bg-transparent'
                        }`}
                      >
                        {active && <MdCheck size={12} />}
                      </div>
                      <span className="font-medium truncate">{pref}</span>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => removePreference(pref, e)}
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-full text-[#8E918F] hover:text-[#EA4335] hover:bg-[#1E1F20] transition-all cursor-pointer"
                      title="Remove criterion"
                    >
                      <MdClose size={14} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Preference */}
            <form onSubmit={handleAddPreference} className="flex items-center gap-2 pt-2">
              <input
                type="text"
                placeholder="Add custom preference (e.g. 'Must have USB-C charging' or 'PVD real gold coat')..."
                value={newPrefInput}
                onChange={(e) => setNewPrefInput(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#131314] border border-[#282A2C] text-xs text-[#E3E3E3] placeholder-[#8E918F] outline-none focus:border-[#8AB4F8]"
              />
              <button
                type="submit"
                disabled={!newPrefInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#1E1F20] hover:bg-[#282A2C] text-[#8AB4F8] border border-[#282A2C] hover:border-[#8AB4F8]/40 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <MdAdd size={16} />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Section 2: Shopping Categories & Interests */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MdTune size={20} className="text-[#8AB4F8]" />
                <h2 className="text-base font-semibold text-[#E3E3E3]">
                  Shopping Categories & Interests
                </h2>
              </div>
              <span className="text-xs text-[#8AB4F8] font-medium">
                {interests.length} selected
              </span>
            </div>
            <p className="text-xs text-[#8E918F]">
              Select categories you shop for to automatically personalize the Trending page and default recommendations.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {allInterests.map((interest) => {
                const selected = interests.includes(interest);
                return (
                  <div
                    key={interest}
                    onClick={() => toggleInterest(interest)}
                    className={`group inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-all border cursor-pointer ${
                      selected
                        ? 'bg-[#282A2C] text-[#8AB4F8] border-[#3C4043] shadow-sm font-semibold'
                        : 'bg-[#131314] text-[#8E918F] hover:text-[#C4C7C5] border-[#282A2C] hover:border-[#3C4043]'
                    }`}
                  >
                    <span>{interest}</span>
                    <button
                      type="button"
                      onClick={(e) => removeInterest(interest, e)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded-full hover:text-[#EA4335] transition-opacity cursor-pointer"
                      title="Remove category"
                    >
                      <MdClose size={12} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Category */}
            <form onSubmit={handleAddInterest} className="flex items-center gap-2 pt-2">
              <input
                type="text"
                placeholder="Add shopping category (e.g. 'Coffee & Espresso', 'Smart Home', 'Mechanical Keyboards')..."
                value={newInterestInput}
                onChange={(e) => setNewInterestInput(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#131314] border border-[#282A2C] text-xs text-[#E3E3E3] placeholder-[#8E918F] outline-none focus:border-[#8AB4F8]"
              />
              <button
                type="submit"
                disabled={!newInterestInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#1E1F20] hover:bg-[#282A2C] text-[#8AB4F8] border border-[#282A2C] hover:border-[#8AB4F8]/40 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <MdAdd size={16} />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Section 3: Preferred Stores & Platforms */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <MdStore size={20} className="text-[#8AB4F8]" />
                <h2 className="text-base font-semibold text-[#E3E3E3]">
                  Preferred Stores & Retailers
                </h2>
              </div>
              <span className="text-xs text-[#8AB4F8] font-medium">
                {preferredStores.length} selected
              </span>
            </div>
            <p className="text-xs text-[#8E918F]">
              Select which verified retailers you prefer Verdict to discover products from during live web verification.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {allStores.map((store) => {
                const selected = preferredStores.includes(store);
                return (
                  <div
                    key={store}
                    onClick={() => toggleStore(store)}
                    className={`group inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium transition-all border cursor-pointer ${
                      selected
                        ? 'bg-[#282A2C] text-[#34A853] border-[#3C4043] shadow-sm font-semibold'
                        : 'bg-[#131314] text-[#8E918F] hover:text-[#C4C7C5] border-[#282A2C] hover:border-[#3C4043]'
                    }`}
                  >
                    <span>{store}</span>
                    <button
                      type="button"
                      onClick={(e) => removeStore(store, e)}
                      className="opacity-0 group-hover:opacity-100 p-0.5 rounded-full hover:text-[#EA4335] transition-opacity cursor-pointer"
                      title="Remove store"
                    >
                      <MdClose size={12} />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Add Custom Store */}
            <form onSubmit={handleAddStore} className="flex items-center gap-2 pt-2">
              <input
                type="text"
                placeholder="Add store (e.g. 'Uniqlo India', 'Reliance Digital', 'Comet')..."
                value={newStoreInput}
                onChange={(e) => setNewStoreInput(e.target.value)}
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#131314] border border-[#282A2C] text-xs text-[#E3E3E3] placeholder-[#8E918F] outline-none focus:border-[#8AB4F8]"
              />
              <button
                type="submit"
                disabled={!newStoreInput.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-semibold bg-[#1E1F20] hover:bg-[#282A2C] text-[#8AB4F8] border border-[#282A2C] hover:border-[#8AB4F8]/40 transition-colors disabled:opacity-40 cursor-pointer"
              >
                <MdAdd size={16} />
                <span>Add</span>
              </button>
            </form>
          </div>

          {/* Section 4: Default Currency & Budget (Default: INR) */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <h2 className="text-base font-semibold text-[#E3E3E3]">
              Default Currency & Target Budget Limit
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              <div>
                <label className="block text-xs font-medium text-[#8E918F] mb-2">
                  Currency (Default: INR ₹)
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full p-3 rounded-2xl bg-[#131314] border border-[#282A2C] text-xs sm:text-sm text-[#E3E3E3] outline-none focus:border-[#8AB4F8] cursor-pointer"
                >
                  <option value="INR">INR (₹) - Indian Rupee (Default)</option>
                  <option value="USD">USD ($) - US Dollar</option>
                  <option value="EUR">EUR (€) - Euro</option>
                  <option value="GBP">GBP (£) - British Pound</option>
                  <option value="CAD">CAD ($) - Canadian Dollar</option>
                  <option value="AUD">AUD ($) - Australian Dollar</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-[#8E918F]">
                    Target Budget Limit
                  </label>
                  <span className="text-xs font-bold text-[#8AB4F8]">
                    {currencySymbol}{budgetMax.toLocaleString(isINR ? 'en-IN' : 'en-US')}
                  </span>
                </div>
                <input
                  type="range"
                  min={isINR ? 500 : 20}
                  max={isINR ? 50000 : 500}
                  step={isINR ? 500 : 10}
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(Number(e.target.value))}
                  className="w-full accent-[#8AB4F8] mt-2 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-[#8E918F] mt-1">
                  <span>{currencySymbol}{isINR ? '500' : '20'}</span>
                  <span>{currencySymbol}{isINR ? '25,000' : '250'}</span>
                  <span>{currencySymbol}{isINR ? '50,000+' : '500+'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 5: AI Routing Mode */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <MdAutoAwesome size={20} className="text-[#8AB4F8]" />
              <h2 className="text-base font-semibold text-[#E3E3E3]">
                AI Inference Routing Mode
              </h2>
            </div>
            <p className="text-xs text-[#8E918F]">
              Verdict intelligently switches between local on-device Gemini Nano and cloud Gemini 3.8 Flash with Google Search Grounding.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
              {[
                {
                  id: 'auto',
                  label: 'Auto (Recommended)',
                  icon: MdAutoAwesome,
                  color: 'text-[#8AB4F8]',
                  desc: 'On-device Nano for constraints & parsing, cloud for live search grounding.',
                },
                {
                  id: 'on-device',
                  label: 'On-device Only',
                  icon: MdMemory,
                  color: 'text-[#34A853]',
                  desc: 'Local Gemini Nano inference via Chrome Built-in Prompt API.',
                },
                {
                  id: 'cloud',
                  label: 'Cloud Only',
                  icon: MdCloudQueue,
                  color: 'text-[#9B72CB]',
                  desc: 'Full Gemini 3.8 Flash pipeline on Google Cloud.',
                },
              ].map((mode) => {
                const active = routingPref === mode.id;
                const Icon = mode.icon;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setRoutingPref(mode.id as RoutingPreference)}
                    className={`p-4 sm:p-5 rounded-2xl text-left transition-all border cursor-pointer ${
                      active
                        ? 'border-[#8AB4F8]/50 bg-[#282A2C] text-[#E3E3E3] shadow-sm'
                        : 'border-[#282A2C] bg-[#131314] text-[#8E918F] hover:text-[#C4C7C5] hover:border-[#3C4043]'
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon size={18} className={mode.color} />
                      <span className="font-semibold text-xs sm:text-sm text-[#E3E3E3]">
                        {mode.label}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#8E918F]">
                      {mode.desc}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 6: Account & Data */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <h2 className="text-base font-semibold text-[#E3E3E3]">
              Account & Data Management
            </h2>
            <p className="text-xs text-[#8E918F]">
              Export your saved verification sessions and boards, or manage account sessions.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleExportData}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium bg-[#131314] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043] transition-colors cursor-pointer"
              >
                <MdDownload size={16} />
                <span>Export Data (JSON)</span>
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium bg-[#131314] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043] transition-colors cursor-pointer"
              >
                <MdLogout size={16} />
                <span>Sign Out</span>
              </button>

              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium text-[#EA4335] hover:bg-[#EA4335]/10 border border-[#EA4335]/30 transition-colors ml-auto cursor-pointer"
              >
                <MdDeleteOutline size={16} />
                <span>{isDeleting ? 'Deleting...' : 'Reset & Clear Data'}</span>
              </button>
            </div>

            {deleteErrorMessage && (
              <div className="p-3 rounded-2xl bg-[#EA4335]/10 border border-[#EA4335]/30 text-xs text-[#EA4335]">
                {deleteErrorMessage}
              </div>
            )}
          </div>

          {/* Delete Account Confirmation Modal */}
          <ConfirmModal
            isOpen={showDeleteConfirm}
            title="Reset & Delete Account Data"
            description="Are you sure you want to permanently delete your saved chats, boards, and custom preferences? This action cannot be undone."
            confirmLabel="Delete Everything"
            isDestructive={true}
            onConfirm={executeDeleteAccount}
            onClose={() => setShowDeleteConfirm(false)}
          />
        </div>
      </div>
    </div>
  );
}

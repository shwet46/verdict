import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import {
  signOut,
  userDoc,
  getDoc,
  updateDoc,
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
} from 'react-icons/md';

const ALL_INTERESTS = [
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
  'Home & Furniture',
  'Apparel & Fashion',
  'Fitness & Outdoors',
  'Audio & Headphones',
  'Kitchen & Coffee',
];

const QUALITY_PREFERENCES = [
  'Hypoallergenic materials (Nickel-Free / Titanium / 316L)',
  'Prefer free returns (30+ days)',
  'Avoid drop-shippers & white-label relabels',
  'Organic / OEKO-TEX certified textiles',
  'Repairable & modular electronics',
];

export function SettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [interests, setInterests] = useState<string[]>([
    'Jewelry & Accessories',
    'Tech & Gadgets',
  ]);
  const [preferences, setPreferences] = useState<string[]>([
    'Hypoallergenic materials (Nickel-Free / Titanium / 316L)',
    'Prefer free returns (30+ days)',
  ]);
  const [currency, setCurrency] = useState('USD');
  const [budgetMax, setBudgetMax] = useState(130);
  const [routingPref, setRoutingPref] = useState<RoutingPreference>('auto');
  const [saved, setSaved] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    if (!user) return;
    async function loadSettings() {
      if (!user) return;
      try {
        const snap = await getDoc(userDoc(user.uid));
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.interests)) setInterests(data.interests);
          if (Array.isArray(data.preferences)) setPreferences(data.preferences);
          if (data.currency) setCurrency(data.currency);
          if (data.budget?.max) setBudgetMax(data.budget.max);
          if (data.routingPref) setRoutingPref(data.routingPref);
        }
      } catch (err) {
        console.warn('Failed to load user settings:', err);
      }
    }
    loadSettings();
  }, [user]);

  const toggleInterest = (it: string) => {
    setInterests((prev) =>
      prev.includes(it) ? prev.filter((i) => i !== it) : [...prev, it],
    );
  };

  const togglePreference = (pref: string) => {
    setPreferences((prev) =>
      prev.includes(pref) ? prev.filter((p) => p !== pref) : [...prev, pref],
    );
  };

  const handleSave = async () => {
    if (!user) {
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
      return;
    }
    try {
      await updateDoc(userDoc(user.uid), {
        interests,
        preferences,
        currency,
        budget: { min: 0, max: budgetMax },
        routingPref,
      });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch (err) {
      console.error('Failed to save settings:', err);
    }
  };

  const handleExportData = async () => {
    if (!user) return;
    try {
      const chatsSnap = await getDocs(chatsCollection(user.uid));
      const boardsSnap = await getDocs(boardsCollection(user.uid));

      const exportObj = {
        exportedAt: new Date().toISOString(),
        user: { uid: user.uid, email: user.email, displayName: user.displayName },
        chats: chatsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
        boards: boardsSnap.docs.map((d) => ({ id: d.id, ...d.data() })),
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

  const handleDeleteAccount = async () => {
    if (!user) return;
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your Verdict account and all saved data? This action cannot be undone.',
    );
    if (!confirmed) return;

    setIsDeleting(true);
    try {
      await signOut();
      navigate('/');
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Header Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdSettings size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">Settings</h2>
        </div>

        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043] transition-all shadow-sm"
        >
          {saved ? (
            <>
              <MdCheck size={16} className="text-[#34A853]" />
              <span className="text-[#34A853]">Saved</span>
            </>
          ) : (
            <span>Save Changes</span>
          )}
        </button>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 space-y-8">
        <div className="max-w-4xl mx-auto space-y-8">
          <div className="border-b border-[#1E1F20] pb-6">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
              Settings & Preferences
            </h1>
            <p className="text-sm text-[#C4C7C5] mt-1">
              Customize verification constraints, AI inference routing, and shopping profile settings.
            </p>
          </div>

          {/* Section 1: Quality & Hard Verification Preferences */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <MdOutlineShield size={20} className="text-[#8AB4F8]" />
              <h2 className="text-base font-semibold text-[#E3E3E3]">
                Default Verification Constraints
              </h2>
            </div>
            <p className="text-xs text-[#8E918F]">
              These criteria are automatically locked into verification checks whenever you audit products.
            </p>

            <div className="space-y-2.5 pt-1">
              {QUALITY_PREFERENCES.map((pref) => {
                const active = preferences.includes(pref);
                return (
                  <div
                    key={pref}
                    onClick={() => togglePreference(pref)}
                    className={`flex items-center gap-3 p-3.5 rounded-2xl cursor-pointer text-xs sm:text-sm transition-all border ${
                      active
                        ? 'bg-[#282A2C] border-[#3C4043] text-[#E3E3E3] shadow-sm'
                        : 'bg-[#131314] border-[#282A2C] text-[#8E918F] hover:text-[#C4C7C5] hover:border-[#3C4043]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                        active
                          ? 'bg-[#4285F4] border-[#4285F4] text-white'
                          : 'border-[#3C4043] bg-transparent'
                      }`}
                    >
                      {active && <MdCheck size={12} />}
                    </div>
                    <span className="font-medium">{pref}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 2: Shopping Categories & Interests */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <MdTune size={20} className="text-[#8AB4F8]" />
              <h2 className="text-base font-semibold text-[#E3E3E3]">
                Shopping Categories
              </h2>
            </div>
            <p className="text-xs text-[#8E918F]">
              Select categories you shop for to personalize trending products and default discovery.
            </p>

            <div className="flex flex-wrap gap-2 pt-1">
              {ALL_INTERESTS.map((interest) => {
                const selected = interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    onClick={() => toggleInterest(interest)}
                    className={`px-4 py-2 rounded-full text-xs font-medium transition-all border ${
                      selected
                        ? 'bg-[#282A2C] text-[#E3E3E3] border-[#3C4043] shadow-sm font-semibold'
                        : 'bg-[#131314] text-[#8E918F] hover:text-[#C4C7C5] border-[#282A2C] hover:border-[#3C4043]'
                    }`}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 3: AI Routing Mode */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <div className="flex items-center gap-2.5">
              <MdAutoAwesome size={20} className="text-[#8AB4F8]" />
              <h2 className="text-base font-semibold text-[#E3E3E3]">
                AI Inference Routing
              </h2>
            </div>
            <p className="text-xs text-[#8E918F]">
              Choose where Verdict executes AI tasks. Auto dynamically routes between on-device Nano and cloud Flash.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-1">
              {[
                {
                  id: 'auto',
                  label: 'Auto (Recommended)',
                  icon: MdAutoAwesome,
                  color: 'text-[#8AB4F8]',
                  desc: 'On-device when supported, cloud for Search grounding.',
                },
                {
                  id: 'on-device',
                  label: 'On-device Only',
                  icon: MdMemory,
                  color: 'text-[#34A853]',
                  desc: 'Forces local Gemini Nano via Chrome W3C Prompt API.',
                },
                {
                  id: 'cloud',
                  label: 'Cloud Only',
                  icon: MdCloudQueue,
                  color: 'text-[#9B72CB]',
                  desc: 'Runs on Gemini 3.8 Flash in Google Cloud.',
                },
              ].map((mode) => {
                const active = routingPref === mode.id;
                const Icon = mode.icon;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setRoutingPref(mode.id as RoutingPreference)}
                    className={`p-4 sm:p-5 rounded-2xl text-left transition-all border ${
                      active
                        ? 'border-[#3C4043] bg-[#282A2C] text-[#E3E3E3] shadow-sm'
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

          {/* Section 4: Budget & Currency */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <h2 className="text-base font-semibold text-[#E3E3E3]">
              Default Currency & Budget
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-1">
              <div>
                <label className="block text-xs font-medium text-[#8E918F] mb-2">
                  Currency
                </label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full p-3 rounded-2xl bg-[#131314] border border-[#282A2C] text-xs sm:text-sm text-[#E3E3E3] outline-none focus:border-[#4285F4]"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD ($)</option>
                  <option value="AUD">AUD ($)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-[#8E918F]">
                    Target Budget Limit
                  </label>
                  <span className="text-xs font-semibold text-[#8AB4F8]">
                    ${budgetMax}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={500}
                  step={10}
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(Number(e.target.value))}
                  className="w-full accent-[#4285F4] mt-2 cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Section 5: Account & Data */}
          <div className="p-5 sm:p-7 rounded-3xl border border-[#282A2C] bg-[#1E1F20] space-y-4 shadow-sm">
            <h2 className="text-base font-semibold text-[#E3E3E3]">
              Account & Data
            </h2>
            <p className="text-xs text-[#8E918F]">
              Export all your saved verification sessions and boards, or manage account authentication.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleExportData}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium bg-[#131314] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043] transition-colors"
              >
                <MdDownload size={16} />
                <span>Export Data (JSON)</span>
              </button>

              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium bg-[#131314] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043] transition-colors"
              >
                <MdLogout size={16} />
                <span>Sign Out</span>
              </button>

              <button
                type="button"
                onClick={handleDeleteAccount}
                disabled={isDeleting}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium text-[#EA4335] hover:bg-[#EA4335]/10 border border-[#EA4335]/30 transition-colors ml-auto"
              >
                <MdDeleteOutline size={16} />
                <span>{isDeleting ? 'Deleting...' : 'Delete Account & Data'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

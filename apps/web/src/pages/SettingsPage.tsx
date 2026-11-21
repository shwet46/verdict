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
  MdWarning,
} from 'react-icons/md';

const ALL_INTERESTS = [
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
  'Home & Furniture',
  'Apparel',
  'Fitness',
  'Audio & Headphones',
  'Kitchen & Coffee',
];

export function SettingsPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [interests, setInterests] = useState<string[]>(['Jewelry & Accessories', 'Tech & Gadgets']);
  const [currency, setCurrency] = useState('USD');
  const [budgetMax, setBudgetMax] = useState(60);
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

  const handleSave = async () => {
    if (!user) return;
    try {
      await updateDoc(userDoc(user.uid), {
        interests,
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

      const blob = new Blob([JSON.stringify(exportObj, null, 2)], { type: 'application/json' });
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
      // In production, invoke callable function deleteUserData({ uid: user.uid })
      await signOut();
      navigate('/');
    } catch (err: any) {
      alert(`Delete failed: ${err.message}`);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto p-6 sm:p-10 space-y-8 max-w-4xl">
      {/* Header */}
      <div className="border-b border-[var(--v-outline)]15 pb-6">
        <h1 className="text-3xl font-bold tracking-tight gradient-text">Settings</h1>
        <p className="text-sm text-[var(--v-text-secondary)] mt-1">
          Manage your shopping preferences, AI routing, and personal data.
        </p>
      </div>

      {/* Section 1: AI Routing Mode */}
      <div
        className="p-6 rounded-2xl border border-[var(--v-outline)]20 space-y-4"
        style={{ backgroundColor: 'var(--v-surface)' }}
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--v-text-primary)]">
            AI Inference Routing
          </h2>
          <p className="text-xs text-[var(--v-text-secondary)] mt-0.5">
            Choose where Verdict executes AI tasks. Auto dynamically routes between on-device Nano and cloud Flash.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            {
              id: 'auto',
              label: 'Auto (Recommended)',
              desc: 'On-device when supported, cloud for Search grounding.',
            },
            {
              id: 'on-device',
              label: 'On-device Only',
              desc: 'Enforces local execution via Chrome Gemini Nano.',
            },
            {
              id: 'cloud',
              label: 'Cloud Only',
              desc: 'Direct execution via Firebase AI Logic cloud endpoint.',
            },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRoutingPref(opt.id as RoutingPreference)}
              className={`p-3.5 rounded-xl border text-left transition-colors ${
                routingPref === opt.id
                  ? 'border-[var(--v-blue)] bg-[var(--v-surface-high)] text-[var(--v-text-primary)]'
                  : 'border-[var(--v-outline)]25 bg-[var(--v-surface)] text-[var(--v-text-secondary)] hover:border-[var(--v-outline)]'
              }`}
            >
              <div className="font-semibold text-xs text-[var(--v-text-primary)]">{opt.label}</div>
              <div className="text-[11px] text-[var(--v-text-muted)] mt-1 leading-normal">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Section 2: Currency & Budget Preferences */}
      <div
        className="p-6 rounded-2xl border border-[var(--v-outline)]20 space-y-4"
        style={{ backgroundColor: 'var(--v-surface)' }}
      >
        <h2 className="text-base font-semibold text-[var(--v-text-primary)]">
          Budget &amp; Currency
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs text-[var(--v-text-muted)] block mb-1">Preferred Currency</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="w-full p-2.5 rounded-xl bg-[var(--v-surface-high)] border border-[var(--v-outline)]30 text-xs text-[var(--v-text-primary)] outline-none"
            >
              <option value="USD">USD ($)</option>
              <option value="EUR">EUR (€)</option>
              <option value="INR">INR (₹)</option>
              <option value="GBP">GBP (£)</option>
              <option value="CAD">CAD ($)</option>
            </select>
          </div>

          <div>
            <label className="text-xs text-[var(--v-text-muted)] block mb-1">Default Item Budget Cap</label>
            <input
              type="number"
              value={budgetMax}
              onChange={(e) => setBudgetMax(Number(e.target.value))}
              min={10}
              max={10000}
              className="w-full p-2.5 rounded-xl bg-[var(--v-surface-high)] border border-[var(--v-outline)]30 text-xs text-[var(--v-text-primary)] outline-none"
            />
          </div>
        </div>
      </div>

      {/* Section 3: Shopping Interests */}
      <div
        className="p-6 rounded-2xl border border-[var(--v-outline)]20 space-y-4"
        style={{ backgroundColor: 'var(--v-surface)' }}
      >
        <div>
          <h2 className="text-base font-semibold text-[var(--v-text-primary)]">
            Shopping Interests
          </h2>
          <p className="text-xs text-[var(--v-text-secondary)] mt-0.5">
            Select the categories displayed on your Trending feed.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {ALL_INTERESTS.map((it) => {
            const selected = interests.includes(it);
            return (
              <button
                key={it}
                type="button"
                onClick={() => toggleInterest(it)}
                className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                  selected
                    ? 'bg-[var(--v-blue)] text-white'
                    : 'bg-[var(--v-surface-high)] text-[var(--v-text-secondary)] hover:text-white'
                }`}
              >
                {it}
              </button>
            );
          })}
        </div>
      </div>

      {/* Save Button */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          className="px-6 py-2.5 rounded-full text-xs sm:text-sm font-semibold bg-[var(--v-blue)] text-white hover:opacity-90 transition-opacity flex items-center gap-2 shadow"
        >
          {saved && <MdCheck size={16} />}
          <span>{saved ? 'Saved!' : 'Save Changes'}</span>
        </button>
      </div>

      {/* Section 4: Data & Account Actions */}
      <div
        className="p-6 rounded-2xl border border-[var(--v-outline)]20 space-y-4"
        style={{ backgroundColor: 'var(--v-surface)' }}
      >
        <h2 className="text-base font-semibold text-[var(--v-text-primary)]">
          Data &amp; Privacy
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportData}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--v-surface-high)] hover:bg-[var(--v-surface-highest)] text-[var(--v-text-primary)] border border-[var(--v-outline)]25 transition-colors"
          >
            <MdDownload size={16} />
            <span>Export Data (JSON)</span>
          </button>

          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium bg-[var(--v-surface-high)] hover:bg-[var(--v-surface-highest)] text-[var(--v-text-primary)] border border-[var(--v-outline)]25 transition-colors"
          >
            <MdLogout size={16} />
            <span>Sign Out</span>
          </button>

          <button
            type="button"
            onClick={handleDeleteAccount}
            disabled={isDeleting}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-medium text-[var(--v-red)] hover:bg-[var(--v-red)]10 border border-[var(--v-red)]30 transition-colors ml-auto"
          >
            <MdDeleteOutline size={16} />
            <span>{isDeleting ? 'Deleting...' : 'Delete Account & Data'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

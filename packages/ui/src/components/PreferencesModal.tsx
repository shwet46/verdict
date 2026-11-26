import React, { useState } from 'react';
import {
  MdClose,
  MdTune,
  MdCheck,
  MdOutlineShield,
  MdArrowForward,
  MdShoppingBag,
} from 'react-icons/md';

export interface PreferencesModalProps {
  isOpen: boolean;
  initialInterests?: string[];
  initialPreferences?: string[];
  initialCurrency?: string;
  initialBudget?: number;
  onSave: (preferences: {
    interests: string[];
    preferences: string[];
    currency: string;
    budgetMax: number;
  }) => Promise<void> | void;
  onSkip: () => void;
  onClose: () => void;
}

const POPULAR_CATEGORIES = [
  'Tech & Gadgets',
  'Apparel & Fashion',
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Audio & Headphones',
  'Kitchen & Coffee',
  'Home & Furniture',
];

const POPULAR_CRITERIA = [
  '316L Surgical Stainless Steel (Anti-Tarnish & Sweatproof for Indian Weather)',
  'Hypoallergenic & Nickel-Free (Prevents skin discoloration & allergies)',
  '7-day easy returns & verified replacement (Amazon.in / Myntra / Nykaa)',
  'Avoid unverified brass core drop-shippers (e.g. cheap alloy copies)',
  'BIS Hallmarked / Certified metal authenticity',
  'Organic / GOTS certified textiles',
  'Repairable & modular electronics (r/mkindia approved)',
];

export function PreferencesModal({
  isOpen,
  initialInterests = ['Tech & Gadgets', 'Jewelry & Accessories'],
  initialPreferences = [
    '316L Surgical Stainless Steel (Anti-Tarnish & Sweatproof for Indian Weather)',
    'Hypoallergenic & Nickel-Free (Prevents skin discoloration & allergies)',
    '7-day easy returns & verified replacement (Amazon.in / Myntra / Nykaa)',
  ],
  initialCurrency = 'INR',
  initialBudget = 5000,
  onSave,
  onSkip,
  onClose,
}: PreferencesModalProps) {
  const [interests, setInterests] = useState<string[]>(initialInterests);
  const [preferences, setPreferences] = useState<string[]>(initialPreferences);
  const [currency, setCurrency] = useState(initialCurrency);
  const [budgetMax, setBudgetMax] = useState(initialBudget);
  const [saving, setSaving] = useState(false);

  if (!isOpen) return null;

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

  const handleSaveClick = async () => {
    setSaving(true);
    try {
      await onSave({
        interests,
        preferences,
        currency,
        budgetMax,
      });
    } finally {
      setSaving(false);
    }
  };

  const isINR = currency === 'INR';
  const currencySymbol = isINR ? '₹' : '$';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/80 backdrop-blur-md animate-fade-in">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-3xl overflow-hidden border border-[#282A2C] shadow-2xl bg-[#1E1F20]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-[#282A2C] bg-[#1E1F20] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#131314] border border-[#282A2C] flex items-center justify-center text-[#8AB4F8] shrink-0">
              <MdTune size={20} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[#E3E3E3]">
                Personalize Your Shopping Preferences
              </h2>
              <p className="text-xs text-[#8E918F] mt-0.5">
                Set default criteria for AI product verification and personalized trending feeds.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full hover:bg-[#282A2C] text-[#8E918F] hover:text-white transition-colors cursor-pointer"
            title="Close"
          >
            <MdClose size={18} />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
          {/* Section 1: Categories */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C4C7C5] flex items-center gap-1.5">
                <MdShoppingBag size={14} className="text-[#8AB4F8]" />
                <span>What do you shop for?</span>
              </label>
              <span className="text-[11px] text-[#8E918F]">
                {interests.length} selected
              </span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              {POPULAR_CATEGORIES.map((cat) => {
                const selected = interests.includes(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleInterest(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer ${
                      selected
                        ? 'bg-[#8AB4F8] text-[#001D35] font-semibold shadow-sm'
                        : 'bg-[#131314] text-[#C4C7C5] hover:text-white border border-[#282A2C] hover:border-[#3C4043]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Section 2: Quality Constraints */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold uppercase tracking-wider text-[#C4C7C5] flex items-center gap-1.5">
                <MdOutlineShield size={14} className="text-[#8AB4F8]" />
                <span>Quality & Verification Standards</span>
              </label>
              <span className="text-[11px] text-[#8E918F]">
                {preferences.length} selected
              </span>
            </div>
            <div className="space-y-2">
              {POPULAR_CRITERIA.map((criterion) => {
                const active = preferences.includes(criterion);
                return (
                  <div
                    key={criterion}
                    onClick={() => togglePreference(criterion)}
                    className={`flex items-center gap-3 p-3 rounded-2xl cursor-pointer text-xs transition-all border ${
                      active
                        ? 'bg-[#131314] border-[#8AB4F8]/40 text-[#E3E3E3] shadow-sm'
                        : 'bg-[#131314] border-[#282A2C] text-[#8E918F] hover:text-[#C4C7C5] hover:border-[#3C4043]'
                    }`}
                  >
                    <div
                      className={`w-4 h-4 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                        active
                          ? 'bg-[#8AB4F8] border-[#8AB4F8] text-[#001D35]'
                          : 'border-[#3C4043] bg-transparent'
                      }`}
                    >
                      {active && <MdCheck size={12} />}
                    </div>
                    <span className="font-medium leading-snug">{criterion}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Section 3: Currency & Budget Limit */}
          <div className="p-4 rounded-2xl bg-[#131314] border border-[#282A2C] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#C4C7C5]">Default Currency & Budget Cap</span>
              <span className="text-xs font-bold text-[#8AB4F8]">
                {currencySymbol}{budgetMax.toLocaleString(isINR ? 'en-IN' : 'en-US')}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] text-[#8E918F] mb-1">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-[#1E1F20] border border-[#282A2C] text-xs text-[#E3E3E3] outline-none cursor-pointer"
                >
                  <option value="INR">INR (₹) - Indian Rupee (Default)</option>
                  <option value="USD">USD ($) - US Dollar</option>
                  <option value="EUR">EUR (€) - Euro</option>
                  <option value="GBP">GBP (£) - British Pound</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] text-[#8E918F] mb-1">Target Budget Limit</label>
                <input
                  type="range"
                  min={isINR ? 500 : 20}
                  max={isINR ? 50000 : 500}
                  step={isINR ? 500 : 10}
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(Number(e.target.value))}
                  className="w-full accent-[#8AB4F8] mt-2 cursor-pointer"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions (Skippable) */}
        <div className="p-4 sm:p-5 border-t border-[#282A2C] bg-[#1E1F20] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            onClick={onSkip}
            className="px-4 py-2 rounded-full text-xs font-medium text-[#8E918F] hover:text-[#E3E3E3] hover:bg-[#282A2C] transition-colors cursor-pointer"
          >
            Skip for now & continue to chat
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={handleSaveClick}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full text-xs font-semibold bg-[#8AB4F8] hover:bg-[#A8C7FA] text-[#001D35] transition-all shadow-sm disabled:opacity-40 cursor-pointer"
          >
            <span>{saving ? 'Saving...' : 'Save & Continue'}</span>
            <MdArrowForward size={15} />
          </button>
        </div>
      </div>
    </div>
  );
}

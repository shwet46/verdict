import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { VerdictLogo, Chip } from '@verdict/ui';
import {
  userDoc,
  setDoc,
  serverTimestamp,
  type RoutingPreference,
} from '@verdict/core';
import {
  MdCheckCircle,
  MdMemory,
  MdArrowForward,
  MdArrowBack,
  MdInfoOutline,
} from 'react-icons/md';

const SHOPPING_INTERESTS = [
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
  '316L Surgical Stainless Steel (Anti-Tarnish & Sweatproof for Indian Weather)',
  'Hypoallergenic & Nickel-Free (Prevents green skin discoloration & itching)',
  '7-day easy returns & verified replacement (Amazon.in / Myntra / Nykaa)',
  'Avoid unverified brass core drop-shippers (e.g. Meesho cheap alloy copies)',
  'BIS Hallmarked / Certified metal authenticity',
  'Organic / GOTS certified textiles',
  'Repairable & modular electronics (r/mkindia approved)',
];

export function OnboardingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    'Jewelry & Accessories',
    'Tech & Gadgets',
  ]);
  const [budgetMax, setBudgetMax] = useState<number>(1000);
  const [currency, setCurrency] = useState('INR');
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([
    '316L Surgical Stainless Steel (Anti-Tarnish & Sweatproof for Indian Weather)',
    'Hypoallergenic & Nickel-Free (Prevents green skin discoloration & itching)',
  ]);
  const [routingPref, setRoutingPref] = useState<RoutingPreference>('auto');

  // Gemini Nano Live Capability Check
  const [nanoStatus, setNanoStatus] = useState<'checking' | 'ready' | 'downloadable' | 'unsupported'>('checking');

  useEffect(() => {
    async function checkNano() {
      try {
        const winAi = (window as any).ai;
        if (winAi?.languageModel) {
          const capabilities = await winAi.languageModel.capabilities();
          if (capabilities.available === 'readily') {
            setNanoStatus('ready');
          } else if (capabilities.available === 'after-download') {
            setNanoStatus('downloadable');
          } else {
            setNanoStatus('unsupported');
          }
        } else {
          setNanoStatus('unsupported');
        }
      } catch {
        setNanoStatus('unsupported');
      }
    }
    checkNano();
  }, []);

  const toggleInterest = (interest: string) => {
    if (selectedInterests.includes(interest)) {
      setSelectedInterests(selectedInterests.filter((i) => i !== interest));
    } else {
      setSelectedInterests([...selectedInterests, interest]);
    }
  };

  const togglePref = (pref: string) => {
    if (selectedPrefs.includes(pref)) {
      setSelectedPrefs(selectedPrefs.filter((p) => p !== pref));
    } else {
      setSelectedPrefs([...selectedPrefs, pref]);
    }
  };

  const handleFinish = async () => {
    const profile = {
      interests: selectedInterests,
      budget: { min: 0, max: budgetMax },
      currency,
      preferences: selectedPrefs,
      routingPref,
      onboardingComplete: true,
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem('verdict_user_profile', JSON.stringify(profile));
      window.dispatchEvent(new CustomEvent('verdict_profile_updated', { detail: profile }));
    } catch (e) {
      console.warn('LocalStorage save error:', e);
    }

    if (user) {
      try {
        await setDoc(
          userDoc(user.uid),
          {
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || 'Shopper',
            photoURL: user.photoURL || null,
            interests: selectedInterests,
            budget: { min: 0, max: budgetMax },
            currency,
            preferences: selectedPrefs,
            routingPref,
            onboardingComplete: true,
            updatedAt: serverTimestamp(),
          },
          { merge: true },
        );
      } catch (err) {
        console.warn('Failed to save onboarding to Firestore:', err);
      }
    }

    navigate('/app/trending');
  };

  return (
    <div
      className="min-h-screen flex flex-col justify-between p-6 sm:p-12 text-[#E3E3E3]"
      style={{ backgroundColor: 'var(--v-bg)' }}
    >
      {/* Header */}
      <div className="max-w-xl mx-auto w-full flex items-center justify-between">
        <div className="flex items-center gap-2">
          <VerdictLogo size={28} />
          <span className="font-bold text-base gradient-text">Verdict Setup</span>
        </div>
        <div className="text-xs text-[#8E918F] font-medium">
          Step {step} of 3
        </div>
      </div>

      {/* Main Step Body */}
      <div className="max-w-xl mx-auto w-full my-auto py-8">
        {/* Step 1: Shopping Interests */}
        {step === 1 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                What do you shop for most?
              </h2>
              <p className="text-xs sm:text-sm text-[#C4C7C5]">
                Pick your frequent categories to personalize your weekly Trending discovery feed.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 pt-2">
              {SHOPPING_INTERESTS.map((interest) => {
                const selected = selectedInterests.includes(interest);
                return (
                  <Chip
                    key={interest}
                    label={interest}
                    selected={selected}
                    onClick={() => toggleInterest(interest)}
                    className="py-2 px-4 text-xs sm:text-sm"
                  />
                );
              })}
            </div>
          </div>
        )}

        {/* Step 2: Budget & Quality Preferences */}
        {step === 2 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Default Budget &amp; Standards
              </h2>
              <p className="text-xs sm:text-sm text-[#C4C7C5]">
                Set baseline standards so Verdict flags over-budget or non-compliant listings automatically.
              </p>
            </div>

            {/* Currency & Budget */}
            <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-[#1E1F20] border border-[#282A2C]">
              <div>
                <label className="text-xs text-[#8E918F] block mb-1">Currency</label>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                  className="w-full p-2.5 rounded-xl bg-[#282A2C] border border-[#282A2C] text-xs text-[#E3E3E3] outline-none"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="INR">INR (₹)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD ($)</option>
                </select>
              </div>

              <div>
                <label className="text-xs text-[#8E918F] block mb-1">Typical Item Budget Cap</label>
                <div className="flex items-center gap-1.5 p-2 rounded-xl bg-[#282A2C] border border-[#282A2C] text-xs">
                  <span>{currency === 'INR' ? '₹' : currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$'}</span>
                  <input
                    type="number"
                    value={budgetMax}
                    onChange={(e) => setBudgetMax(Number(e.target.value))}
                    min={currency === 'INR' ? 100 : 5}
                    max={currency === 'INR' ? 100000 : 5000}
                    className="w-full bg-transparent border-0 outline-none text-xs text-[#E3E3E3]"
                  />
                </div>
              </div>
            </div>

            {/* Quality Preferences */}
            <div className="space-y-2.5">
              <label className="text-xs font-semibold text-[#8E918F] uppercase tracking-wider block">
                Quality &amp; Sourcing Guardrails
              </label>
              <div className="space-y-2">
                {QUALITY_PREFERENCES.map((pref) => {
                  const selected = selectedPrefs.includes(pref);
                  return (
                    <div
                      key={pref}
                      onClick={() => togglePref(pref)}
                      className={`p-3 rounded-xl border text-xs cursor-pointer flex items-center justify-between transition-colors ${
                        selected
                          ? 'bg-[#1E1F20] border-[#4285F4] text-[#E3E3E3] font-medium'
                          : 'bg-[#1E1F20] border-[#282A2C] text-[#8E918F] hover:text-[#C4C7C5]'
                      }`}
                    >
                      <span>{pref}</span>
                      {selected && <MdCheckCircle size={18} className="text-[#4285F4]" />}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Hybrid AI & Gemini Nano Check */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Private On-Device AI
              </h2>
              <p className="text-xs sm:text-sm text-[#C4C7C5]">
                Verdict uses Firebase AI Logic with Chrome Gemini Nano for on-device prompt execution.
              </p>
            </div>

            {/* Nano Detection Card */}
            <div className="p-5 rounded-2xl bg-[#1E1F20] border border-[#282A2C] space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <MdMemory size={24} className="text-[#4285F4]" />
                  <span className="font-semibold text-sm">Chrome Gemini Nano</span>
                </div>

                {nanoStatus === 'ready' && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#34A853]20 text-[#34A853]">
                    Ready on device
                  </span>
                )}
                {nanoStatus === 'downloadable' && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#FBBC04]20 text-[#FBBC04]">
                    Downloading model
                  </span>
                )}
                {nanoStatus === 'unsupported' && (
                  <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-[#282A2C] text-[#C4C7C5]">
                    Cloud fallback active
                  </span>
                )}
                {nanoStatus === 'checking' && (
                  <span className="text-xs text-[#8E918F]">Checking hardware...</span>
                )}
              </div>

              <p className="text-xs text-[#C4C7C5] leading-relaxed">
                {nanoStatus === 'ready'
                  ? 'Your Chrome browser supports on-device prompt execution. Review parsing and claim checking will execute locally with zero latency.'
                  : 'On non-Nano environments, Verdict seamlessly uses Gemini 3.8 Flash in the cloud via Firebase AI Logic. No action needed.'}
              </p>
            </div>

            {/* AI Routing Preference */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#8E918F] uppercase tracking-wider block">
                Preferred AI Routing Mode
              </label>
              <div className="grid grid-cols-3 gap-2 text-xs">
                {(['auto', 'on-device', 'cloud'] as RoutingPreference[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setRoutingPref(mode)}
                    className={`py-2.5 px-3 rounded-xl border text-center capitalize transition-colors font-medium ${
                      routingPref === mode
                        ? 'bg-[#4285F4] border-[#4285F4] text-white'
                        : 'bg-[#1E1F20] border-[#282A2C] text-[#C4C7C5] hover:border-[#3C4043]'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation */}
      <div className="max-w-xl mx-auto w-full flex items-center justify-between pt-6 border-t border-[#282A2C]">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="flex items-center gap-1 px-4 py-2 rounded-full text-xs font-medium text-[#C4C7C5] hover:text-white"
          >
            <MdArrowBack size={16} />
            <span>Back</span>
          </button>
        ) : (
          <div />
        )}

        {step < 3 ? (
          <button
            type="button"
            onClick={() => setStep(step + 1)}
            className="flex items-center gap-1 px-6 py-2.5 rounded-full text-xs font-semibold bg-[#4285F4] text-white hover:opacity-90"
          >
            <span>Next</span>
            <MdArrowForward size={16} />
          </button>
        ) : (
          <button
            type="button"
            onClick={handleFinish}
            className="flex items-center gap-1 px-6 py-2.5 rounded-full text-xs font-semibold bg-[#34A853] text-white hover:opacity-90 shadow"
          >
            <span>Complete Setup</span>
            <MdCheckCircle size={16} />
          </button>
        )}
      </div>
    </div>
  );
}

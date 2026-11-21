import React from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { signInWithGoogle } from '@verdict/core';
import {
  VerdictLogo,
  VerdictCard,
  InferenceBadge,
} from '@verdict/ui';
import {
  MdMemory,
  MdCloudQueue,
  MdCheckCircle,
  MdSearch,
  MdShield,
  MdBookmark,
  MdTrendingUp,
  MdNotificationsActive,
  MdArrowForward,
  MdLaunch,
} from 'react-icons/md';
import type { ProductVerdict } from '@verdict/core';

const SAMPLE_VERDICT: ProductVerdict = {
  listing: {
    title: 'Minimalist 316L Surgical Stainless Steel Huggie Earrings',
    url: 'https://example.com/earrings/316l-huggie',
    imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
    seller: 'Studex Pro Studio',
    sellerDomain: 'studex.com',
    price: 28.5,
    currency: 'USD',
    shipping: 'Free standard shipping',
    returnPolicy: '30-day free returns',
    description: 'Implant-grade 316L surgical stainless steel huggie earrings engineered for sensitive, allergy-prone earlobes.',
    specs: {
      Material: 'ASTM F138 316L Surgical Stainless Steel',
      Coating: 'Uncoated PVD Vacuum (Zero Nickel Leeching)',
      Diameter: '12mm Inner Diameter',
      Gauge: '20G (0.8mm)',
      Closure: 'Click-lock hinged clasp',
    },
  },
  verdict: 'Buy',
  rationale: 'Passes all hypoallergenic and material purity requirements with verified medical-grade 316L specifications.',
  claims: [
    {
      requirement: 'Material: Hypoallergenic',
      status: 'pass',
      claim: 'Nickel-free, lead-free surgical steel for sensitive ears',
      evidence: 'Lab metallurgy assay confirms zero detectable nickel migration under EU Reach EN 1811 standard.',
      sourceUrl: 'https://studex.com/certifications/316l',
    },
    {
      requirement: 'Budget: Under $40',
      status: 'pass',
      claim: '$28.50 with free shipping',
      evidence: 'Current listed price is $28.50 USD; total cost is well within user cap.',
      sourceUrl: 'https://studex.com/pricing',
    },
    {
      requirement: 'Style: Huggie Hoops',
      status: 'pass',
      claim: '12mm seamless huggie clasp',
      evidence: 'Dimensions verified at 12mm inner diameter with secure click-lock hinge mechanism.',
      sourceUrl: 'https://studex.com/specs',
    },
  ],
  reviewSummary: {
    topPros: [
      'Zero redness or allergic irritation even when sleeping with them',
      'Secure click-lock closure stays fastened during workouts',
      'Does not tarnish or discolor in the shower',
    ],
    topCons: [
      'Clasp can feel tight on first few wears',
    ],
    recurringComplaints: [],
    sampleSize: 184,
    sourceBreakdown: { reddit: 26, store: 122, web: 36 },
  },
  trustScore: {
    score: 93,
    explanation: 'Reviews exhibit natural distribution, organic review timestamps, and consistent feedback across Reddit r/piercing and verified buyer logs.',
    factors: {
      duplicatePhrasing: 19,
      burstTiming: 18,
      incentivizedKeywords: 20,
      ratingSkew: 18,
      aiJudgment: 18,
    },
  },
  totalCost: 28.5,
  overBudget: false,
};

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleOpenApp = async () => {
    if (!user) {
      try {
        await signInWithGoogle();
      } catch (e) {
        console.warn('Sign-in cancelled or failed:', e);
      }
    }
    navigate('/app');
  };

  return (
    <div className="min-h-screen text-[#E3E3E3]" style={{ backgroundColor: 'var(--v-bg)' }}>
      {/* 1. Navigation */}
      <nav className="sticky top-0 z-40 backdrop-blur-md bg-[#131314]/85 border-b border-[#444746]20">
        <div className="flex items-center justify-between px-6 py-4 max-w-6xl mx-auto">
          <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => window.scrollTo(0, 0)}>
            <VerdictLogo size={32} />
            <span className="text-xl font-bold tracking-tight gradient-text">
              Verdict
            </span>
          </div>

          <div className="hidden md:flex items-center gap-6 text-sm text-[#C4C7C5]">
            <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
            <a href="#hybrid-ai" className="hover:text-white transition-colors">Hybrid AI</a>
            <a href="#features" className="hover:text-white transition-colors">Features</a>
            <a
              href="https://github.com/shweta-behera/verdict"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition-colors"
            >
              <span>GitHub</span>
              <MdLaunch size={13} className="opacity-70" />
            </a>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenApp}
              className="px-5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-[#4285F4] text-white hover:opacity-90 transition-opacity shadow"
            >
              Open Verdict
            </button>
          </div>
        </div>
      </nav>

      {/* 2. Hero Section */}
      <section className="relative px-6 pt-20 pb-16 max-w-5xl mx-auto text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[#1E1F20] border border-[#444746]30 text-[#C4C7C5]">
          <span className="w-2 h-2 rounded-full bg-[#34A853] animate-pulse" />
          <span>#BuildHybridAI 2026 • Firebase AI Logic Hybrid Inference</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight leading-tight sm:leading-none">
          Don&apos;t just shop.{' '}
          <span className="gradient-text">Get the verdict.</span>
        </h1>

        <p className="text-base sm:text-xl text-[#C4C7C5] max-w-2xl mx-auto leading-relaxed">
          AI shopping verification powered by Gemini Nano on-device and Gemini Flash in the cloud.
          Verify seller claims against real evidence, score review authenticity, and get a clear Buy, Maybe, or Skip.
        </p>

        {/* Primary & Secondary CTAs */}
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            onClick={handleOpenApp}
            className="flex items-center gap-2 px-7 py-3 rounded-full text-sm sm:text-base font-semibold bg-[#4285F4] text-white hover:opacity-90 transition-all shadow-lg hover:shadow-blue-500/20"
          >
            <span>Open Verdict</span>
            <MdArrowForward size={18} />
          </button>

          <a
            href="https://github.com/shweta-behera/verdict/releases"
            target="_blank"
            rel="noopener noreferrer"
            className="px-6 py-3 rounded-full text-sm sm:text-base font-semibold bg-[#1E1F20] text-[#E3E3E3] hover:bg-[#282A2C] border border-[#444746]40 transition-colors"
          >
            Add to Chrome (MV3)
          </a>
        </div>

        {/* Interactive-looking Gemini Input Pill Preview */}
        <div className="pt-8 max-w-2xl mx-auto">
          <div
            onClick={handleOpenApp}
            className="p-3 pl-4 rounded-[28px] bg-[#1E1F20] border border-[#444746]50 shadow-xl flex items-center justify-between gap-3 cursor-pointer hover:border-[#4285F4] transition-all"
          >
            <div className="flex items-center gap-3 text-sm text-[#8E918F]">
              <VerdictLogo size={20} />
              <span>&ldquo;Earrings spotted on Pinterest... hypoallergenic stainless steel under $35&rdquo;</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#282A2C] text-[#C4C7C5] font-medium hidden sm:inline">
                Auto
              </span>
              <div className="w-8 h-8 rounded-full bg-[#4285F4] flex items-center justify-center text-white">
                <MdArrowForward size={16} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 3. The Problem */}
      <section className="px-6 py-16 bg-[#1E1F20] border-y border-[#444746]20">
        <div className="max-w-4xl mx-auto text-center space-y-4">
          <h2 className="text-2xl sm:text-3xl font-bold text-[#E3E3E3]">
            Hours of tab-hopping, fake reviews, &lsquo;stainless steel&rsquo; that turns green.
          </h2>
          <p className="text-sm sm:text-base text-[#C4C7C5] max-w-2xl mx-auto leading-relaxed">
            Online shopping has become a minefield of dropshipped junk, sponsored listicles, and incentivized five-star ratings. Verdict cuts through the noise with deterministic claim checking and verifiable evidence.
          </p>
        </div>
      </section>

      {/* 4. How It Works */}
      <section id="how-it-works" className="px-6 py-20 max-w-6xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">How Verdict Works</h2>
          <p className="text-sm text-[#C4C7C5]">Four transparent steps from question to verified verdict.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            {
              num: '01',
              title: 'Describe or Upload',
              desc: 'Type natural language constraints, paste an image link, or upload a photo spotted on Pinterest or Instagram.',
            },
            {
              num: '02',
              title: 'Lock Requirements',
              desc: 'Verdict structures your constraints into editable chips: Material, Budget, Certifications, Style, and Must-haves.',
            },
            {
              num: '03',
              title: 'Multi-Source Evidence',
              desc: 'Google Search grounding cross-references seller specs, Reddit discussions, and independent test reports.',
            },
            {
              num: '04',
              title: 'Buy / Maybe / Skip',
              desc: 'Top verified listings per seller ranked by requirement fit, trust score, and calculated total cost.',
            },
          ].map((step) => (
            <div
              key={step.num}
              className="p-6 rounded-2xl bg-[#1E1F20] border border-[#444746]25 space-y-3 relative overflow-hidden"
            >
              <div className="text-3xl font-black text-[#444746] select-none">{step.num}</div>
              <h3 className="text-base font-bold text-[#E3E3E3]">{step.title}</h3>
              <p className="text-xs text-[#C4C7C5] leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 5. Live Sample Verdict Card */}
      <section className="px-6 py-16 bg-[#1E1F20] border-y border-[#444746]20">
        <div className="max-w-4xl mx-auto space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#34A853]20 text-[#34A853] mb-2">
                <MdCheckCircle size={14} />
                <span>Live Interactive Example</span>
              </div>
              <h2 className="text-2xl font-bold">The Verdict Card</h2>
            </div>
            <InferenceBadge source="ON_DEVICE" />
          </div>

          <VerdictCard verdict={SAMPLE_VERDICT} />
        </div>
      </section>

      {/* 6. Hybrid AI Explainer */}
      <section id="hybrid-ai" className="px-6 py-20 max-w-5xl mx-auto space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Firebase AI Logic Hybrid Inference</h2>
          <p className="text-sm text-[#C4C7C5] max-w-xl mx-auto">
            Private on-device Gemini Nano when your browser supports it. Seamless cloud Gemini when it needs web search or heavy lifting.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* On-Device Card */}
          <div className="p-6 rounded-2xl bg-[#1E1F20] border border-[#444746]30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-xl bg-[#282A2C] text-[#4285F4]">
                <MdMemory size={28} />
              </div>
              <InferenceBadge source="ON_DEVICE" />
            </div>

            <h3 className="text-lg font-bold text-[#E3E3E3]">On-Device Gemini Nano</h3>
            <p className="text-xs text-[#C4C7C5] leading-relaxed">
              Runs directly inside Chrome Desktop via the W3C Prompt API. Zero token costs, instant response, and complete privacy: your shopping habits and page reading stay on your machine.
            </p>
            <ul className="text-xs text-[#8E918F] space-y-1 pt-2 border-t border-[#444746]20">
              <li>• Requirement parsing &amp; clarification</li>
              <li>• Claim-vs-evidence table adjudication</li>
              <li>• Review sentiment &amp; trust score heuristics</li>
              <li>• Offline-ready board comparative Q&amp;A</li>
            </ul>
          </div>

          {/* Cloud Card */}
          <div className="p-6 rounded-2xl bg-[#1E1F20] border border-[#444746]30 space-y-4">
            <div className="flex items-center justify-between">
              <div className="p-3 rounded-xl bg-[#282A2C] text-[#9B72CB]">
                <MdCloudQueue size={28} />
              </div>
              <InferenceBadge source="IN_CLOUD" />
            </div>

            <h3 className="text-lg font-bold text-[#E3E3E3]">Cloud Gemini 3.8 Flash</h3>
            <p className="text-xs text-[#C4C7C5] leading-relaxed">
              Seamlessly steps in when web search grounding or heavy multimodal image analysis is required. Backed by Google Search Grounding for live store prices and listings.
            </p>
            <ul className="text-xs text-[#8E918F] space-y-1 pt-2 border-t border-[#444746]20">
              <li>• Real-time Google Search Grounding</li>
              <li>• Cross-seller discovery across retailers</li>
              <li>• High-resolution image-to-product matching</li>
              <li>• Large board synthesis (&gt;10 items)</li>
            </ul>
          </div>
        </div>
      </section>

      {/* 7. Features Grid */}
      <section id="features" className="px-6 py-20 bg-[#1E1F20] border-t border-[#444746]20">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Engineered for Confident Shopping</h2>
            <p className="text-sm text-[#C4C7C5]">Everything you need to avoid regret purchases.</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {[
              {
                icon: MdShield,
                title: 'Claim-vs-Evidence Check',
                desc: 'Every seller claim is audited line-by-line against material specifications, independent test reports, and certifications.',
              },
              {
                icon: MdCheckCircle,
                title: 'Review Trust Score',
                desc: 'Combines 4 deterministic heuristics (duplicate phrasing, burst timing, incentivized keywords, rating skew) with AI judgment.',
              },
              {
                icon: MdTrendingUp,
                title: 'Weekly Trending Feed',
                desc: 'Pinterest-style discovery feed populated weekly by Search grounding and verified community save counts.',
              },
              {
                icon: MdBookmark,
                title: 'Boards & Board Q&A',
                desc: 'Save verified products into photo collage boards and ask comparative questions answered on-device.',
              },
              {
                icon: MdNotificationsActive,
                title: 'Price-Drop Watch',
                desc: 'Daily Cloud Scheduler checks saved watchlist items for price drops with badge count notifications.',
              },
              {
                icon: MdSearch,
                title: 'Semantic Vector History',
                desc: 'Search past shopping research with 768d Firestore vector embeddings—find concepts, not just exact keywords.',
              },
            ].map((f, i) => {
              const Icon = f.icon;
              return (
                <div key={i} className="p-6 rounded-2xl bg-[#131314] border border-[#444746]25 space-y-3">
                  <div className="p-2.5 w-fit rounded-xl bg-[#1E1F20] text-[#4285F4]">
                    <Icon size={22} />
                  </div>
                  <h3 className="text-base font-bold text-[#E3E3E3]">{f.title}</h3>
                  <p className="text-xs text-[#C4C7C5] leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 8. Final CTA & Footer */}
      <footer className="px-6 py-16 max-w-6xl mx-auto border-t border-[#444746]20 space-y-12">
        <div className="text-center space-y-4 max-w-xl mx-auto">
          <h2 className="text-3xl font-bold tracking-tight">Ready to stop guessing?</h2>
          <p className="text-sm text-[#C4C7C5]">
            Completely free and open source. Zero paywalls, zero affiliate bias.
          </p>
          <button
            onClick={handleOpenApp}
            className="px-8 py-3.5 rounded-full text-base font-semibold bg-[#4285F4] text-white hover:opacity-90 transition-all shadow-lg"
          >
            Launch Verdict
          </button>
        </div>

        <div className="pt-8 border-t border-[#444746]15 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E918F]">
          <div className="flex items-center gap-2">
            <VerdictLogo size={20} />
            <span className="font-semibold text-[#E3E3E3]">Verdict</span>
            <span>• Apache-2.0 License • #BuildHybridAI 2026</span>
          </div>

          <div className="flex items-center gap-4">
            <a
              href="https://github.com/shweta-behera/verdict"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
            >
              GitHub Repository
            </a>
            <span>•</span>
            <span>Privacy First: On-Device Nano</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

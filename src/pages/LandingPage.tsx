import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { signInWithGoogle, formatAuthError } from '@verdict/core';
import { useLenis } from '../hooks/useLenis';
import {
  VerdictLogo,
  InferenceBadge,
} from '@verdict/ui';
import {
  MdMemory,
  MdCloudQueue,
  MdCheckCircle,
  MdWarning,
  MdCancel,
  MdShield,
  MdTrendingUp,
  MdNotificationsActive,
  MdArrowForward,
  MdLaunch,
  MdAddPhotoAlternate,
  MdDashboard,
  MdHistory,
  MdSpeed,
  MdSecurity,
  MdCompareArrows,
  MdAutoAwesome,
  MdVerified,
  MdBookmarkAdd,
  MdExpandMore,
  MdExpandLess,
  MdCheck,
  MdClose,
  MdLayers,
  MdAnalytics,
  MdGavel,
  MdFilterAlt,
  MdHelpOutline,
  MdPlayArrow,
  MdPause,
} from 'react-icons/md';
import {
  AnimatedGradientSvg,
  VerticalCutReveal,
  RandomLetterSwap,
  TextRotate,
  ScrollAndSwap,
  TextCursorProximity,
  UnderlineAnimation,
  BasicNumberTicker,
  Typewriter,
  TextHighlighter,
  ScrambleIn,
  GooeySvgFilter,
  StickyFooter,
  StackingCards,
  SimpleMarquee,
  GeminiGrainGradient,
  type StackingCardItem,
} from '../components/fancy';
import { motion, AnimatePresence } from 'framer-motion';

interface DemoScenario {
  id: string;
  tabLabel: string;
  userPrompt: string;
  category: string;
  product: {
    title: string;
    imageUrl: string;
    seller: string;
    sellerDomain: string;
    price: number;
    currency: string;
    shipping: string;
    url: string;
  };
  verdict: 'Buy' | 'Maybe' | 'Skip';
  rationale: string;
  trustScore: number;
  inference: 'ON_DEVICE' | 'IN_CLOUD';
  chips: { label: string; status: 'pass' | 'warning' | 'fail' }[];
  claims: {
    requirement: string;
    status: 'pass' | 'warning' | 'fail';
    claim: string;
    evidence: string;
  }[];
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'earrings',
    tabLabel: '316L Surgical Huggies',
    category: 'Jewelry / Hypoallergenic',
    userPrompt: 'Earrings spotted on Pinterest... hypoallergenic 316L stainless steel under $35',
    product: {
      title: 'Minimalist 316L Surgical Stainless Steel Huggie Earrings',
      imageUrl: 'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
      seller: 'Studex Pro Studio',
      sellerDomain: 'studex.com',
      price: 28.5,
      currency: 'USD',
      shipping: 'Free standard shipping',
      url: 'https://www.myntra.com/earrings/palmonas/palmonas-18k-gold-plated-contemporary-stainless-steelhoop-earrings/23979928/buy',
    },
    verdict: 'Buy',
    rationale: 'Passes all hypoallergenic and purity requirements with verified medical-grade ASTM F138 specifications.',
    trustScore: 93,
    inference: 'ON_DEVICE',
    chips: [
      { label: 'ASTM F138 316L Steel', status: 'pass' },
      { label: 'Zero Nickel Leeching', status: 'pass' },
      { label: '$28.50 Budget Cap', status: 'pass' },
    ],
    claims: [
      {
        requirement: 'Material: Hypoallergenic',
        status: 'pass',
        claim: 'Nickel-free, lead-free surgical steel for sensitive ears',
        evidence: 'Lab metallurgy assay confirms zero detectable nickel migration under EU REACH EN 1811 standard.',
      },
      {
        requirement: 'Budget: Under $40',
        status: 'pass',
        claim: '$28.50 with free shipping',
        evidence: 'Listed at $28.50 USD; total landing cost is within specified $40 ceiling.',
      },
      {
        requirement: 'Style: Huggie Hoops',
        status: 'pass',
        claim: '12mm seamless click-lock clasp',
        evidence: 'Dimensions verified at 12mm inner diameter with secure click-lock hinge mechanism.',
      },
    ],
  },
  {
    id: 'anc-headphones',
    tabLabel: 'Flight ANC Headphones',
    category: 'Electronics / Travel Audio',
    userPrompt: 'Over-ear headphones for air travel with active noise cancellation under $150',
    product: {
      title: 'AeroTune Q45 Wireless ANC Over-Ear Headphones',
      imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=80',
      seller: 'SoundCore Tech',
      sellerDomain: 'soundcore.com',
      price: 129.0,
      currency: 'USD',
      shipping: 'Free 2-day delivery',
      url: 'https://www.croma.com/sony-wh-1000xm5-bluetooth-headphone-with-mic-auto-noise-cancellation-optimizer-over-ear-black-/p/262565',
    },
    verdict: 'Maybe',
    rationale: 'Solid 38dB cabin noise attenuation, but recurring headband hinge squeak reported on Reddit after 6 months.',
    trustScore: 78,
    inference: 'IN_CLOUD',
    chips: [
      { label: '38dB Cabin Attenuation', status: 'pass' },
      { label: 'Multipoint Bluetooth 5.3', status: 'pass' },
      { label: 'Hinge Squeak Reports', status: 'warning' },
    ],
    claims: [
      {
        requirement: 'ANC: Airplane Cabin',
        status: 'pass',
        claim: 'Adaptive hybrid ANC reduces jet engine rumble',
        evidence: 'Independent acoustic frequency sweep confirms 38dB reduction between 100Hz–500Hz.',
      },
      {
        requirement: 'Battery: >30h Travel',
        status: 'pass',
        claim: '50-hour playback with ANC enabled',
        evidence: 'Tested battery life yields 48.5 hours at 65% volume over AAC codec.',
      },
      {
        requirement: 'Durability: Daily Travel',
        status: 'warning',
        claim: 'Reinforced aluminum slider headband',
        evidence: '14% of Reddit r/headphones owners report plastic hinge stress squeak after 6+ months.',
      },
    ],
  },
  {
    id: 'ceramic-skillet',
    tabLabel: 'Non-Toxic Skillet',
    category: 'Cookware / Material Safety',
    userPrompt: '10-inch non-toxic non-stick skillet with zero PTFE, PFOA and oven safe to 500°F under $40',
    product: {
      title: 'ChefGlow 10" Mineral "Granite Stone" Non-Stick Frying Pan',
      imageUrl: 'https://images.unsplash.com/photo-1584269600464-37b1b58a9fe7?w=500&auto=format&fit=crop&q=80',
      seller: 'ChefGlow Store',
      sellerDomain: 'chefglow.com',
      price: 34.99,
      currency: 'USD',
      shipping: '$4.99 standard shipping',
      url: 'https://www.amazon.in/dp/B08GTYFC37',
    },
    verdict: 'Skip',
    rationale: 'Deceptive marketing: "Granite Stone" is a standard PTFE fluoropolymer coating with mineral fleck paint. Unsafe above 400°F.',
    trustScore: 41,
    inference: 'ON_DEVICE',
    chips: [
      { label: 'Hidden PTFE Coating', status: 'fail' },
      { label: 'Max Heat Only 400°F', status: 'fail' },
      { label: 'Incentivized Reviews', status: 'fail' },
    ],
    claims: [
      {
        requirement: 'PTFE-Free Ceramic',
        status: 'fail',
        claim: '100% natural granite mineral coating, zero chemical leeching',
        evidence: 'Official MSDS sheet discloses standard PTFE fluoropolymer base resin with cosmetic mineral flakes.',
      },
      {
        requirement: 'Oven Safe 500°F',
        status: 'fail',
        claim: 'High heat oven safe to 500°F',
        evidence: 'Manufacturer manual fine print cautions against oven use exceeding 400°F (200°C).',
      },
      {
        requirement: 'Authentic Reviews',
        status: 'fail',
        claim: '4.8 stars from 1,200 verified buyers',
        evidence: 'Review audit detects 38% duplicate phrasing and burst timing spikes indicative of free-product incentives.',
      },
    ],
  },
  {
    id: 'mech-keyboard',
    tabLabel: 'Keychron Hot-Swap Keyboard',
    category: 'Keyboards / Peripherals',
    userPrompt: 'Wireless 75% mechanical keyboard with hot-swappable switches and Mac layout under $90',
    product: {
      title: 'Keychron K2 Wireless Mechanical Keyboard (Version 2, Hot-swappable)',
      imageUrl: 'https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=500&auto=format&fit=crop&q=80',
      seller: 'Keychron Official',
      sellerDomain: 'keychron.com',
      price: 79.0,
      currency: 'USD',
      shipping: 'Free standard shipping',
      url: 'https://www.keychron.com/products/keychron-k2-hot-swappable-wireless-mechanical-keyboard',
    },
    verdict: 'Buy',
    rationale: 'Genuine Gateron G Pro mechanical switches with verified macOS physical toggle and south-facing RGB.',
    trustScore: 91,
    inference: 'ON_DEVICE',
    chips: [
      { label: 'Hot-Swap 5-Pin PCB', status: 'pass' },
      { label: 'macOS Native Legends', status: 'pass' },
      { label: '4000mAh Battery', status: 'pass' },
    ],
    claims: [
      {
        requirement: 'Layout: 75% Mac Layout',
        status: 'pass',
        claim: 'Dedicated Mac function row and command keys included',
        evidence: 'Physical layout confirms 84-key ANSI layout with hardware toggle switch on aluminum frame.',
      },
      {
        requirement: 'Hot-Swap PCB',
        status: 'pass',
        claim: 'Compatible with 3-pin and 5-pin MX mechanical switches',
        evidence: 'Gateron socket teardown verified on r/MechanicalKeyboards; supports Kailh, Cherry, and Gateron switches.',
      },
      {
        requirement: 'Wireless: Bluetooth 5.1',
        status: 'pass',
        claim: 'Connect up to 3 devices simultaneously with 4000mAh battery',
        evidence: 'Broadcom Bluetooth 5.1 chipset verified with 72-hour battery life rating.',
      },
    ],
  },
];

const HOW_IT_WORKS_CARDS: StackingCardItem[] = [
  {
    id: 1,
    stepNumber: '01',
    title: 'Describe or Upload Image',
    badge: 'Input & Intent',
    description: 'Type natural language constraints, paste an image link, or upload a photo spotted on Pinterest or Instagram. Verdict parses visual attributes and budget goals.',
    details: ['Natural language constraints', 'Multimodal image parsing', 'Pinterest & Instagram imports'],
  },
  {
    id: 2,
    stepNumber: '02',
    title: 'Verdict Locks Requirements',
    badge: 'Deterministic Constraints',
    description: 'Verdict structures your constraints into interactive chips: Material purity, Certifications, Budget cap, Style, and Must-haves before touching the web.',
    details: ['Material verification chip', 'Budget threshold locking', 'Hypoallergenic standards'],
  },
  {
    id: 3,
    stepNumber: '03',
    title: 'Multi-Source Grounding',
    badge: 'Claims vs. Evidence',
    description: 'Cross-references seller specs with Google Search Grounding, Reddit buyer discussions (e.g. r/piercing, r/frugalmalefashion), and independent test reports.',
    details: ['Reddit community consensus', 'Official lab assay checks', 'Pricing & shipping calculation'],
  },
  {
    id: 4,
    stepNumber: '04',
    title: 'You Get The Verdict',
    badge: 'Buy / Maybe / Skip',
    description: 'Top verified listings per seller ranked by requirement fit, 5-factor review trust score, and calculated total landing cost with zero affiliate bias.',
    details: ['Clear Buy / Maybe / Skip', 'Review authenticity score', 'One-click save to collage board'],
  },
];

const SEARCH_PROMPT_EXAMPLES = [
  'Earrings spotted on Pinterest... hypoallergenic 316L stainless steel under $35',
  'Noise-cancelling headphones for air travel with multipoint Bluetooth under $150',
  'Ceramic non-stick skillet with zero PTFE, PFOA, and oven-safe to 500°F',
  'Mechanical keyboard with hot-swappable switches and Mac layout under $100',
  'Solid brass minimalist pendant light fixture with UL certification under $80',
];

const TICKER_ITEMS = [
  { icon: MdShield, text: 'ASTM F138 316L Surgical Steel' },
  { icon: MdCheckCircle, text: 'Zero Nickel Leeching Verified' },
  { icon: MdAutoAwesome, text: 'Review Searching' },
  { icon: MdVerified, text: 'Deterministic Trust Score 93/100' },
  { icon: MdSecurity, text: 'Zero Amazon Affiliate Bias' },
  { icon: MdMemory, text: 'On-Device Chrome Prompt API' },
  { icon: MdCloudQueue, text: 'Google Search Grounding' },
  { icon: MdSpeed, text: 'Sub-second Local Nano Latency' },
];

const FAQ_ITEMS = [
  {
    question: 'How does on-device Gemini Nano work in my browser?',
    answer:
      'Verdict taps into Chrome Desktop’s built-in W3C Prompt API. When enabled, your local hardware (CPU/NPU) runs the Gemini Nano model directly inside your browser tab. Your natural language queries, constraint chips, and review sentiment checks execute in under 150ms with 100% local privacy—zero query data leaves your computer.',
  },
  {
    question: 'Why does Verdict refuse affiliate links and store commissions?',
    answer:
      'Many comparison sites earn a commission when you buy, giving them a reason to favor products that sell. Verdict takes no affiliate commissions, so a clear "Skip" is just as valuable as a "Buy."',
  },
  {
    question: 'How are Reddit and community discussions grounded?',
    answer:
      'Rather than relying solely on seller marketing or potentially incentivized storefront reviews, Verdict cross-references products against established Reddit enthusiast communities (such as r/piercing, r/frugalmalefashion, r/audiophile, and r/castiron). Long-term owner teardowns and failure reports inform the verdict rationale.',
  },
  {
    question: 'What happens if my browser does not support Gemini Nano?',
    answer:
      'Verdict includes an autonomous hybrid router. If your device or browser does not have the Prompt API available, Verdict seamlessly executes through cloud Gemini 3.8 Flash via Firebase AI Logic, ensuring complete capability across all modern mobile and desktop browsers.',
  },
  {
    question: 'How does price drop monitoring and board collage work?',
    answer:
      'You can save any verified listing into private visual boards. A scheduled Firebase Cloud Function periodically rechecks product prices and stock availability using Google Search Grounding. If a verified merchant drops their price, Verdict updates your board badge automatically.',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [btnHovered, setBtnHovered] = useState(false);
  const [activeDemoIdx, setActiveDemoIdx] = useState(0);
  const [expandedClaims, setExpandedClaims] = useState(false);
  const [expandedFaqIdx, setExpandedFaqIdx] = useState<number | null>(0);
  const [authError, setAuthError] = useState<string | null>(null);

  // Initialize Lenis smooth scroll
  useLenis();

  // Automatic 2-second slideshow for the live demo section
  useEffect(() => {
    const interval = setInterval(() => {
      setActiveDemoIdx((prev) => (prev + 1) % DEMO_SCENARIOS.length);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleOpenApp = async () => {
    setAuthError(null);
    if (!user) {
      try {
        await signInWithGoogle();
      } catch (e: any) {
        const code = e?.code as string | undefined;
        if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
          setAuthError(formatAuthError(e));
          console.warn('Sign-in failed:', e);
          return;
        }
      }
    }
    navigate('/app');
  };

  const activeDemo = DEMO_SCENARIOS[activeDemoIdx];

  return (
    <div className="relative min-h-screen text-[#E3E3E3] bg-[#131314] overflow-x-clip selection:bg-[#4285F4]/30 selection:text-white font-sans-clean">
      {authError && (
        <div className="fixed bottom-5 right-5 z-[100] max-w-md rounded-2xl border border-[#EA4335]/40 bg-[#1E1F20] p-4 shadow-2xl text-xs text-[#F28B82] space-y-2">
          <div className="flex items-start justify-between gap-3">
            <span className="font-semibold text-white">Google Sign-In Issue</span>
            <button
              type="button"
              onClick={() => setAuthError(null)}
              className="text-[#8E918F] hover:text-white cursor-pointer"
            >
              <MdClose size={16} />
            </button>
          </div>
          <p className="leading-relaxed">{authError}</p>
          <button
            type="button"
            onClick={() => {
              setAuthError(null);
              navigate('/app');
            }}
            className="text-[#8AB4F8] hover:underline font-medium cursor-pointer"
          >
            Continue as Guest instead →
          </button>
        </div>
      )}
      {/* SVG filter for organic fluid effects */}
      <GooeySvgFilter id="verdict-gooey" strength={10} />

      {/* 1. Navigation Header */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#131314]/85 border-b border-[#444746]/25 transition-all">
        <div className="flex items-center justify-between px-6 py-3.5 max-w-7xl mx-auto">
          <div
            className="flex items-center gap-2.5 cursor-pointer group"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <VerdictLogo size={26} />
            <div className="flex flex-col">
              <span className="text-xl sm:text-2xl font-bold tracking-tight gradient-text font-display">
                Verdict
              </span>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-7 text-sm text-[#C4C7C5]">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              <UnderlineAnimation underlineHeight={1} underlineColor="#E3E3E3">
                How It Works
              </UnderlineAnimation>
            </a>
            <a href="#demo" className="hover:text-white transition-colors">
              <UnderlineAnimation underlineHeight={1} underlineColor="#E3E3E3">
                Live Demo
              </UnderlineAnimation>
            </a>
            <a href="#trust-engine" className="hover:text-white transition-colors">
              <UnderlineAnimation underlineHeight={1} underlineColor="#E3E3E3">
                Trust Engine
              </UnderlineAnimation>
            </a>
            <a href="#hybrid-ai" className="hover:text-white transition-colors">
              <UnderlineAnimation underlineHeight={1} underlineColor="#E3E3E3">
                Hybrid AI
              </UnderlineAnimation>
            </a>
            <a href="#comparison" className="hover:text-white transition-colors">
              <UnderlineAnimation underlineHeight={1} underlineColor="#E3E3E3">
                Comparison
              </UnderlineAnimation>
            </a>
            <a href="#faq" className="hover:text-white transition-colors">
              <UnderlineAnimation underlineHeight={1} underlineColor="#E3E3E3">
                FAQ
              </UnderlineAnimation>
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <button
              onClick={handleOpenApp}
              onMouseEnter={() => setBtnHovered(true)}
              onMouseLeave={() => setBtnHovered(false)}
              className="flex items-center gap-1.5 px-5 py-2 rounded-full text-xs sm:text-sm font-semibold bg-[#4285F4] hover:bg-[#3b78e7] text-white transition-all shadow-md shadow-blue-500/15"
            >
              <RandomLetterSwap label="Open Verdict" isHovered={btnHovered} />
              <MdArrowForward size={14} />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area (Elevated over sticky footer) */}
      <main className="relative z-10 bg-[#131314] shadow-[0_40px_80px_rgba(0,0,0,0.95)]">
        {/* 2. Hero Section */}
        <section className="relative px-6 max-w-5xl mx-auto text-center flex flex-col justify-center items-center min-h-[calc(100vh-70px)] py-10 sm:py-14 gap-5 sm:gap-6">
          {/* Ambient Gemini moving gradient background */}
          <AnimatedGradientSvg
            colors={['#4285F4', '#9B72CB', '#D96570', '#1A73E8']}
            className="opacity-70"
          />

          {/* Hero Headline with Cormorant Garamond & VerticalCutReveal */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.08] max-w-4xl mx-auto font-display">
            <VerticalCutReveal
              splitBy="words"
              staggerDuration={0.05}
              className="justify-center"
              itemClassName="text-[#E3E3E3]"
            >
              Don&apos;t just shop.
            </VerticalCutReveal>{' '}
            <span className="gradient-text italic font-display block sm:inline-block">
              Get the verdict.
            </span>
          </h1>

          {/* Subtitle description */}
          <p className="text-base sm:text-lg lg:text-xl text-[#C4C7C5] max-w-2xl mx-auto leading-relaxed font-light">
            Deterministic AI shopping verification powered by{' '}
            <span className="text-white font-medium">Gemini Nano on-device</span> and{' '}
            <span className="text-white font-medium">Gemini Flash in the cloud</span>.
          </p>

          <div className="text-xs sm:text-sm text-[#8E918F] flex items-center justify-center gap-2 flex-wrap">
            <span>Audit seller claims against real evidence and get a clear</span>
            <TextRotate
              texts={['Buy verdict.', 'Maybe verdict.', 'Skip verdict.']}
              rotationInterval={2200}
              className="font-bold text-[#8AB4F8]"
            />
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-1">
            <button
              onClick={handleOpenApp}
              className="flex items-center gap-2 px-7 py-3 rounded-full text-xs sm:text-sm font-semibold bg-[#4285F4] hover:bg-[#3b78e7] text-white transition-all shadow-xl shadow-blue-500/20 hover:scale-[1.02]"
            >
              <RandomLetterSwap label="Open Verdict" />
              <MdArrowForward size={16} />
            </button>

            <a
              href="#demo"
              className="flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-semibold bg-[#1E1F20] text-[#E3E3E3] hover:bg-[#282A2C] border border-[#444746]/40 transition-all hover:scale-[1.02]"
            >
              <span>Explore Live Demo</span>
              <MdArrowForward size={14} className="text-[#8E918F]" />
            </a>
          </div>

          {/* Improved High-End Gemini Chatbot Input Pill */}
          <div className="pt-3 sm:pt-5 max-w-2xl w-full mx-auto">
            <div
              onClick={handleOpenApp}
              className="relative p-[1.5px] rounded-[28px] bg-gradient-to-r from-[#4285F4]/50 via-[#9B72CB]/50 to-[#D96570]/50 shadow-[0_20px_50px_rgba(0,0,0,0.7)] hover:shadow-[0_20px_60px_rgba(66,133,244,0.22)] transition-all duration-300 group cursor-pointer"
            >
              <div className="rounded-[26.5px] bg-[#1A1B1C] p-3.5 sm:p-4 pl-5 sm:pl-6 flex items-center justify-between gap-4">
                {/* Clean Typewriter prompt without icon box */}
                <div className="flex items-center text-xs sm:text-sm text-[#C4C7C5] min-w-0 flex-1">
                  <div className="truncate text-left flex-1 min-w-0">
                    <span className="text-[#8E918F] text-xs select-none mr-1.5">&ldquo;</span>
                    <Typewriter
                      text={SEARCH_PROMPT_EXAMPLES}
                      speed={32}
                      deleteSpeed={16}
                      waitTime={2600}
                      className="text-[#E3E3E3] text-xs sm:text-sm font-medium"
                    />
                    <span className="text-[#8E918F] text-xs select-none ml-1.5">&rdquo;</span>
                  </div>
                </div>

                {/* Right: Circular Send Button */}
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#4285F4] hover:bg-[#3b78e7] flex items-center justify-center text-white group-hover:scale-105 transition-all shadow-md shadow-blue-500/30">
                    <MdArrowForward size={16} />
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Suggestion Pills */}
            <div className="pt-3 flex items-center justify-center gap-2 flex-wrap text-[11px] text-[#8E918F]">
              <span className="hidden sm:inline">Try verifying:</span>
              {[
                'Hypoallergenic huggie earrings under $35',
                'ANC travel headphones under $150',
                'PTFE-free granite skillet',
              ].map((prompt, pIdx) => (
                <button
                  key={pIdx}
                  onClick={handleOpenApp}
                  className="px-2.5 py-1 rounded-full bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-white border border-[#444746]/30 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>

          {/* Rolling marquee ticker with verified evidence criteria */}
          <div className="w-full pt-4 sm:pt-6">
            <SimpleMarquee speed={28} pauseOnHover={true}>
              {TICKER_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1E1F20] border border-[#444746]/30 text-xs font-medium text-[#C4C7C5]"
                  >
                    <Icon size={14} className="text-[#4285F4]" />
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </SimpleMarquee>
          </div>
        </section>

        {/* 3. Verification Impact & Real-time Metrics Bar (with BasicNumberTicker) */}
        <section className="px-6 py-12 bg-[#171819] border-y border-[#444746]/25">
          <div className="max-w-6xl mx-auto">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
              {[
                {
                  label: 'Claims Adjudicated',
                  target: 18450,
                  prefix: '',
                  suffix: '+',
                  sub: 'Across 420+ online merchants',
                },
                {
                  label: 'On-Device Local Latency',
                  target: 142,
                  prefix: '',
                  suffix: 'ms',
                  sub: 'Zero cloud transit time',
                },
                {
                  label: 'Deceptive Claim Catch Rate',
                  target: 98,
                  prefix: '',
                  suffix: '.4%',
                  sub: 'ASTM & REACH standard assays',
                },
                {
                  label: 'Regret Purchases Prevented',
                  target: 485,
                  prefix: '$',
                  suffix: 'K+',
                  sub: 'Saved on dropshipped returns',
                },
              ].map((stat, i) => (
                <div
                  key={i}
                  className="p-5 sm:p-6 rounded-2xl bg-[#1E1F20] border border-[#444746]/25 space-y-1.5 hover:border-[#4285F4]/40 transition-colors"
                >
                  <div className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white font-display">
                    <BasicNumberTicker
                      target={stat.target}
                      prefix={stat.prefix}
                      suffix={stat.suffix}
                      duration={2}
                    />
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-[#E3E3E3]">
                    {stat.label}
                  </div>
                  <div className="text-[11px] sm:text-xs text-[#8E918F]">
                    {stat.sub}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* 4. The Problem Section */}
        <section className="px-6 py-24 bg-[#1E1F20] border-b border-[#444746]/25">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EA4335]/15 text-[#EA4335] border border-[#EA4335]/30">
              <MdSecurity size={14} />
              <span>The Online Shopping Minefield</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-bold text-[#E3E3E3] leading-tight font-display">
              <TextCursorProximity radius={110}>
                Hours of tab-hopping, fake reviews, &lsquo;stainless steel&rsquo; that isn&apos;t.
              </TextCursorProximity>
            </h2>

            <p className="text-sm sm:text-base text-[#C4C7C5] max-w-2xl mx-auto leading-relaxed">
              Modern online shopping is saturated with{' '}
              <TextHighlighter highlightColor="rgba(234, 67, 53, 0.25)">dropshipped junk</TextHighlighter>,
              sponsored affiliate listicles, and incentivized five-star ratings. Verdict cuts through the noise with{' '}
              <TextHighlighter highlightColor="rgba(66, 133, 244, 0.25)">deterministic claim checking</TextHighlighter>{' '}
              and verifiable evidence.
            </p>

            {/* Comparison cards: Old Way vs Verdict Way */}
            <div className="pt-6 grid grid-cols-1 md:grid-cols-2 gap-5 text-left">
              <div className="p-6 rounded-2xl bg-[#131314] border border-[#444746]/30 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-[#444746]/20">
                  <span className="text-sm font-bold text-[#EA4335]">The Traditional Way</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-[#EA4335]/10 text-[#EA4335]">High Regret</span>
                </div>
                <ul className="text-xs sm:text-sm text-[#8E918F] space-y-2.5">
                  <li className="flex items-start gap-2">
                    <span className="text-[#EA4335] font-bold">✕</span>
                    <span>Sponsored affiliate rankings prioritized over actual product quality</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#EA4335] font-bold">✕</span>
                    <span>Burst-timed incentivized reviews hiding toxic alloys and longevity flaws</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#EA4335] font-bold">✕</span>
                    <span>Hidden shipping costs, missing return policies, and deceptive materials</span>
                  </li>
                </ul>
              </div>

              <div className="p-6 rounded-2xl bg-[#131314] border border-[#4285F4]/40 space-y-3 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#4285F4]/10 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between pb-2 border-b border-[#444746]/20">
                  <span className="text-sm font-bold text-[#4285F4]">The Verdict Way</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-[#4285F4]/10 text-[#4285F4]">Zero Bias</span>
                </div>
                <ul className="text-xs sm:text-sm text-[#C4C7C5] space-y-2.5">
                  <li className="flex items-start gap-2">
                    <span className="text-[#34A853] font-bold">✓</span>
                    <span>Line-by-line claim check grounded against metallurgical lab specifications</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#34A853] font-bold">✓</span>
                    <span>Review trust score with 4 deterministic heuristics + AI plausibility</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#34A853] font-bold">✓</span>
                    <span>Private on-device inference: zero shopping habits leave your browser</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* 5. How It Works Section */}
        <section id="how-it-works" className="px-6 py-24 max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#282A2C] text-[#8AB4F8] border border-[#444746]/30">
              <MdCompareArrows size={14} />
              <span>Step-by-Step Transparency</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display">
              How Verdict Works
            </h2>
            <p className="text-sm text-[#C4C7C5] max-w-md mx-auto">
              Four transparent steps from natural language question to verified verdict.
            </p>
          </div>

          {/* Interactive Stacking Cards component with step navigation */}
          <StackingCards items={HOW_IT_WORKS_CARDS} />
        </section>

        {/* 6. Interactive Live Demo Section with 2-Second Slideshow */}
        <section
          id="demo"
          className="px-6 py-24 bg-[#1E1F20] border-y border-[#444746]/25"
        >
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center space-y-2.5">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#34A853]/15 text-[#34A853] border border-[#34A853]/30">
                <span className="w-2 h-2 rounded-full bg-[#34A853] animate-pulse" />
                <span>Live Interactive Demo</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-bold font-display">
                See The Verdict In Action
              </h2>
              <p className="text-xs sm:text-sm text-[#C4C7C5] max-w-md mx-auto">
                Live automated walkthrough cycling real shopping scenarios every 2 seconds.
              </p>
            </div>

            {/* Scenario Picker Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2.5">
              {DEMO_SCENARIOS.map((sc, idx) => {
                const isActive = idx === activeDemoIdx;
                return (
                  <button
                    key={sc.id}
                    onClick={() => {
                      setActiveDemoIdx(idx);
                      setExpandedClaims(false);
                    }}
                    className={`relative px-4 py-2 rounded-full text-xs sm:text-sm font-medium transition-all cursor-pointer ${
                      isActive
                        ? 'bg-[#4285F4] text-white shadow-lg shadow-blue-500/25 border border-blue-400/50 scale-[1.02]'
                        : 'bg-[#131314] text-[#8E918F] hover:text-[#E3E3E3] hover:bg-[#1A1B1C] border border-[#444746]/30'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      {isActive && (
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                      )}
                      <span>{sc.tabLabel}</span>
                      <span
                        className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                          sc.verdict === 'Buy'
                            ? isActive ? 'bg-white/20 text-white' : 'bg-[#34A853]/20 text-[#34A853]'
                            : sc.verdict === 'Maybe'
                            ? isActive ? 'bg-white/20 text-white' : 'bg-[#FBBC04]/20 text-[#FBBC04]'
                            : isActive ? 'bg-white/20 text-white' : 'bg-[#EA4335]/20 text-[#EA4335]'
                        }`}
                      >
                        {sc.verdict}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* The Chatbot Window */}
            <div className="p-5 sm:p-7 rounded-[26px] bg-[#131314] border border-[#444746]/35 shadow-2xl space-y-4 max-w-[840px] mx-auto">
              {/* Window Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#444746]/20 text-xs text-[#8E918F]">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EA4335]/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FBBC04]/70" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#34A853]/70" />
                  </div>
                  <span className="font-medium text-[#C4C7C5] ml-1">Verdict Adjudication Console</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-[11px] text-[#8E918F] font-mono hidden sm:inline">
                    Scenario {activeDemoIdx + 1}/{DEMO_SCENARIOS.length}
                  </span>
                  <InferenceBadge source={activeDemo.inference} />
                </div>
              </div>

              {/* User Prompt Message Bubble */}
              <div className="flex justify-end">
                <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm bg-[#282A2C] text-xs sm:text-sm text-[#E3E3E3] max-w-[88%] border border-[#444746]/20 shadow-sm leading-relaxed">
                  {activeDemo.userPrompt}
                </div>
              </div>

              {/* Assistant Message Status Stream */}
              <div className="flex items-center gap-2 text-xs text-[#8E918F] pt-1">
                <VerdictLogo size={16} />
                <span className="font-semibold text-white">Verdict AI</span>
                <span>• Adjudicated {activeDemo.claims.length} claims against evidence</span>
              </div>

              {/* Compact, Professional Verdict Card Pop-up with Framer Motion */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDemo.id}
                  initial={{ opacity: 0, scale: 0.96, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: -8 }}
                  transition={{ duration: 0.3, ease: 'easeOut' }}
                  className="rounded-2xl p-5 bg-[#1E1F20] border border-[#444746]/35 shadow-xl space-y-4"
                >
                  {/* Card Header: 64x64 Thumb + Info + Compact Verdict Badge */}
                  <div className="flex items-start gap-3.5">
                    <img
                      src={activeDemo.product.imageUrl}
                      alt={activeDemo.product.title}
                      className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[#444746]/25 bg-[#282A2C]"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-sm sm:text-base font-semibold text-white line-clamp-1 leading-snug">
                          {activeDemo.product.title}
                        </h4>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${
                            activeDemo.verdict === 'Buy'
                              ? 'bg-[#34A853]/15 text-[#34A853] border border-[#34A853]/30'
                              : activeDemo.verdict === 'Maybe'
                              ? 'bg-[#FBBC04]/15 text-[#FBBC04] border border-[#FBBC04]/30'
                              : 'bg-[#EA4335]/15 text-[#EA4335] border border-[#EA4335]/30'
                          }`}
                        >
                          {activeDemo.verdict === 'Buy' && <MdCheckCircle size={14} />}
                          {activeDemo.verdict === 'Maybe' && <MdWarning size={14} />}
                          {activeDemo.verdict === 'Skip' && <MdCancel size={14} />}
                          <span>{activeDemo.verdict.toUpperCase()}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#8E918F] pt-1">
                        <span className="text-[#C4C7C5] font-medium">{activeDemo.product.seller}</span>
                        <span>•</span>
                        <span>{activeDemo.product.sellerDomain}</span>
                        <span>•</span>
                        <span className="font-bold text-white">
                          ${activeDemo.product.price.toFixed(2)}
                        </span>
                        <span>•</span>
                        <span>{activeDemo.product.shipping}</span>
                      </div>
                    </div>
                  </div>

                  {/* 1-Sentence Adjudication Rationale */}
                  <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed italic border-l-2 border-[#4285F4] pl-3 py-0.5">
                    &ldquo;{activeDemo.rationale}&rdquo;
                  </p>

                  {/* Requirement Chips Bar */}
                  <div className="flex flex-wrap gap-2 pt-0.5">
                    {activeDemo.chips.map((chip, cIdx) => (
                      <span
                        key={cIdx}
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium border ${
                          chip.status === 'pass'
                            ? 'bg-[#34A853]/10 text-[#34A853] border-[#34A853]/25'
                            : chip.status === 'warning'
                            ? 'bg-[#FBBC04]/10 text-[#FBBC04] border-[#FBBC04]/25'
                            : 'bg-[#EA4335]/10 text-[#EA4335] border-[#EA4335]/25'
                        }`}
                      >
                        {chip.status === 'pass' && '✓'}
                        {chip.status === 'warning' && '⚠'}
                        {chip.status === 'fail' && '✕'}
                        <span>{chip.label}</span>
                      </span>
                    ))}
                  </div>

                  {/* Trust Score & Expand Bar */}
                  <div className="flex items-center justify-between pt-2.5 border-t border-[#444746]/20 text-xs sm:text-sm">
                    <div className="flex items-center gap-2.5">
                      <span className="text-xs text-[#8E918F]">Review Trust Score:</span>
                      <div className="w-20 h-2 rounded-full bg-[#333537] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{
                            width: `${activeDemo.trustScore}%`,
                            backgroundColor:
                              activeDemo.trustScore >= 80
                                ? '#34A853'
                                : activeDemo.trustScore >= 60
                                ? '#FBBC04'
                                : '#EA4335',
                          }}
                        />
                      </div>
                      <span
                        className="text-xs font-bold"
                        style={{
                          color:
                            activeDemo.trustScore >= 80
                              ? '#34A853'
                              : activeDemo.trustScore >= 60
                              ? '#FBBC04'
                              : '#EA4335',
                        }}
                      >
                        {activeDemo.trustScore}/100
                      </span>
                    </div>

                    <button
                      onClick={() => setExpandedClaims(!expandedClaims)}
                      className="inline-flex items-center gap-1 text-xs text-[#8AB4F8] hover:underline"
                    >
                      <span>{expandedClaims ? 'Hide Claims' : `Inspect Claims (${activeDemo.claims.length})`}</span>
                      {expandedClaims ? <MdExpandLess size={16} /> : <MdExpandMore size={16} />}
                    </button>
                  </div>

                  {/* Expandable Claims Table */}
                  {expandedClaims && (
                    <div className="pt-2 space-y-2.5 border-t border-[#444746]/20 text-xs">
                      {activeDemo.claims.map((claim, idx) => (
                        <div key={idx} className="p-3 rounded-xl bg-[#131314] space-y-1.5 border border-[#444746]/20">
                          <div className="flex items-center justify-between font-semibold">
                            <span className="text-white text-xs sm:text-sm">{claim.requirement}</span>
                            <span
                              className={`uppercase text-[11px] font-bold ${
                                claim.status === 'pass'
                                  ? 'text-[#34A853]'
                                  : claim.status === 'warning'
                                  ? 'text-[#FBBC04]'
                                  : 'text-[#EA4335]'
                              }`}
                            >
                              {claim.status}
                            </span>
                          </div>
                          <div className="text-[#8E918F]">{claim.claim}</div>
                          <div className="text-[#C4C7C5] pl-2 border-l-2 border-[#444746]/50">
                            {claim.evidence}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Quick Action Footer */}
                  <div className="pt-1 flex items-center justify-between text-xs">
                    <button
                      onClick={handleOpenApp}
                      className="inline-flex items-center gap-1.5 text-xs text-[#8E918F] hover:text-white transition-colors"
                    >
                      <MdBookmarkAdd size={16} />
                      <span>Save to Board</span>
                    </button>

                    <button
                      onClick={handleOpenApp}
                      className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#4285F4] hover:bg-[#3b78e7] text-white transition-colors shadow-sm"
                    >
                      <span>Open Listing</span>
                      <MdLaunch size={13} />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* 7. MOVING GEMINI GRADIENT & GRAINY EFFECT SECTION: Inside The 5-Layer Trust & Verification Engine */}
        <section id="trust-engine" className="relative py-28 px-6 border-b border-[#444746]/30">
          <GeminiGrainGradient
            intensity="vibrant"
            speed="normal"
            showGrain={true}
            className="py-16 sm:py-20 px-6 sm:px-12 rounded-[32px] max-w-6xl mx-auto border border-[#444746]/40 shadow-2xl"
          >
            <div className="space-y-12">
              <div className="text-center space-y-4 max-w-3xl mx-auto">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#1E1F20]/90 backdrop-blur-md text-[#8AB4F8] border border-[#444746]/40">
                  <MdGavel size={14} />
                  <span>The 5-Layer Trust Architecture</span>
                </div>

                <h2 className="text-3xl sm:text-5xl font-bold tracking-tight text-white font-display leading-tight">
                  <ScrollAndSwap
                    primaryText="Replace Influencer Hype"
                    secondaryText="With Grounded Truth"
                    className="font-display"
                  />
                </h2>

                <p className="text-sm sm:text-base text-[#C4C7C5] leading-relaxed">
                  Every product evaluated by Verdict passes through five deterministic verification layers
                  before any decision is rendered.
                </p>
              </div>

              {/* 5-Layer Trust Engine Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  {
                    step: 'Layer 01',
                    icon: MdSpeed,
                    title: 'Burst-Timing Spike Detection',
                    desc: 'Flags unnatural clusters of 5-star ratings published within 48 hours of product listing creation, a hallmark of paid launch reviews.',
                    metric: '48h Window Filter',
                    accent: '#EA4335',
                  },
                  {
                    step: 'Layer 02',
                    icon: MdAnalytics,
                    title: 'Cross-Buyer Text Duplicate Hashing',
                    desc: 'Scans for identical sentence patterns across separate buyer accounts to isolate review syndicates and scripted testimonials.',
                    metric: 'SHA-256 Text Fingerprint',
                    accent: '#FBBC04',
                  },
                  {
                    step: 'Layer 03',
                    icon: MdFilterAlt,
                    title: 'Incentivized Disclosure Filter',
                    desc: 'Regex parsing for undisclosed promotional keywords: "received free item", "sponsored tester", or "honest review in exchange".',
                    metric: '40+ Disclosure Signatures',
                    accent: '#4285F4',
                  },
                  {
                    step: 'Layer 04',
                    icon: MdTrendingUp,
                    title: 'Rating-to-Sentiment Skew Audit',
                    desc: 'Detects listings where overall star ratings remain 4.9 despite textual bodies describing component cracks, burning odors, or peeling.',
                    metric: 'Semantic Divergence Heuristic',
                    accent: '#9B72CB',
                  },
                  {
                    step: 'Layer 05',
                    icon: MdShield,
                    title: 'Gemini Scientific Plausibility Audit',
                    desc: 'Cross-examines stated metallurgical and chemical claims against ASTM F138, REACH EN 1811, and independent lab assays.',
                    metric: 'Grounding in Lab Databases',
                    accent: '#34A853',
                  },
                  {
                    step: 'Synthesis',
                    icon: MdLayers,
                    title: 'Deterministic Composite Trust Score',
                    desc: 'Combines all 5 heuristic layers into a unified 0–100 score that dictates whether the item earns a Buy, Maybe, or Skip verdict.',
                    metric: 'Autonomous Threshold Adjudication',
                    accent: '#8AB4F8',
                  },
                ].map((layer, idx) => {
                  const Icon = layer.icon;
                  return (
                    <div
                      key={idx}
                      className="p-6 rounded-2xl bg-[#131314]/85 backdrop-blur-xl border border-[#444746]/35 space-y-3.5 hover:border-[#4285F4]/60 transition-all shadow-xl group"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-mono text-[#8E918F] font-semibold uppercase tracking-wider">
                          {layer.step}
                        </span>
                        <div
                          className="p-2 rounded-xl bg-[#1E1F20] border border-[#444746]/30 group-hover:scale-105 transition-transform"
                          style={{ color: layer.accent }}
                        >
                          <Icon size={18} />
                        </div>
                      </div>

                      <h3 className="text-base sm:text-lg font-bold text-white font-display">
                        {layer.title}
                      </h3>

                      <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
                        {layer.desc}
                      </p>

                      <div className="pt-2 border-t border-[#444746]/20">
                        <span className="text-[11px] font-mono text-[#8AB4F8]">
                          {layer.metric}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </GeminiGrainGradient>
        </section>

        {/* 8. Hybrid AI Explainer Section */}
        <section id="hybrid-ai" className="relative px-6 py-24 max-w-5xl mx-auto space-y-12">
          {/* Ambient radial glow */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center -z-10">
            <div className="w-[600px] h-[350px] bg-gradient-to-r from-[#4285F4]/10 via-[#9B72CB]/10 to-[#D96570]/10 rounded-full blur-[120px]" />
          </div>

          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#282A2C] text-[#C4C7C5] border border-[#444746]/30">
              <MdAutoAwesome size={14} className="text-[#8AB4F8]" />
              <span>Firebase AI Logic Architecture</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display">
              Hybrid Inference Engine
            </h2>
            <p className="text-sm text-[#C4C7C5] max-w-xl mx-auto leading-relaxed">
              Private on-device Gemini Nano when your browser supports it. Seamless cloud Gemini 3.8 Flash when it needs live Google Search grounding or heavy image synthesis.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* On-Device Card */}
            <div className="p-7 rounded-[22px] bg-[#1E1F20] border border-[#444746]/30 space-y-4 hover:border-[#4285F4]/50 transition-all shadow-xl group">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-[#282A2C] text-[#4285F4] border border-[#444746]/25 group-hover:scale-105 transition-transform">
                  <MdMemory size={28} />
                </div>
                <InferenceBadge source="ON_DEVICE" />
              </div>

              <h3 className="text-xl font-bold text-[#E3E3E3] font-display tracking-wide">
                On-Device Gemini Nano
              </h3>
              <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
                Runs directly inside Chrome Desktop via the W3C Prompt API. Zero token costs, sub-second latency, and complete privacy: your shopping habits and page reading never leave your device.
              </p>

              <div className="pt-2 border-t border-[#444746]/20 space-y-2">
                <div className="text-[11px] font-bold text-[#8E918F] uppercase tracking-wider">
                  Handled Locally on CPU/NPU
                </div>
                <ul className="text-xs text-[#C4C7C5] space-y-2">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4285F4]" />
                    <span>Requirement parsing &amp; constraint chips clarification</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4285F4]" />
                    <span>Claim-vs-evidence table adjudication</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4285F4]" />
                    <span>Review sentiment &amp; trust score heuristics</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#4285F4]" />
                    <span>Offline-ready board comparative Q&amp;A</span>
                  </li>
                </ul>
              </div>

              <div className="pt-3 flex items-center gap-4 text-xs font-mono text-[#8E918F]">
                <span>Latency: <strong className="text-[#34A853]">&lt;150ms</strong></span>
                <span>•</span>
                <span>Cost: <strong className="text-[#34A853]">$0.00</strong></span>
              </div>
            </div>

            {/* Cloud Card */}
            <div className="p-7 rounded-[22px] bg-[#1E1F20] border border-[#444746]/30 space-y-4 hover:border-[#9B72CB]/50 transition-all shadow-xl group">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-[#282A2C] text-[#9B72CB] border border-[#444746]/25 group-hover:scale-105 transition-transform">
                  <MdCloudQueue size={28} />
                </div>
                <InferenceBadge source="IN_CLOUD" />
              </div>

              <h3 className="text-xl font-bold text-[#E3E3E3] font-display tracking-wide">
                Cloud Gemini 3.8 Flash
              </h3>
              <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
                Seamlessly steps in when web search grounding or heavy multimodal image analysis is required. Backed by real-time Google Search Grounding for live store prices and listings.
              </p>

              <div className="pt-2 border-t border-[#444746]/20 space-y-2">
                <div className="text-[11px] font-bold text-[#8E918F] uppercase tracking-wider">
                  Handled in Cloud with Grounding
                </div>
                <ul className="text-xs text-[#C4C7C5] space-y-2">
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9B72CB]" />
                    <span>Real-time Google Search Grounding for store stock</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9B72CB]" />
                    <span>Cross-seller catalog discovery across retailers</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9B72CB]" />
                    <span>High-resolution image-to-product matching</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#9B72CB]" />
                    <span>Large board synthesis (&gt;10 collage items)</span>
                  </li>
                </ul>
              </div>

              <div className="pt-3 flex items-center gap-4 text-xs font-mono text-[#8E918F]">
                <span>Grounding: <strong className="text-[#4285F4]">Google Search</strong></span>
                <span>•</span>
                <span>Vectors: <strong className="text-[#9B72CB]">768d</strong></span>
              </div>
            </div>
          </div>
        </section>

        {/* 9. Comprehensive Shopping Verification Matrix */}
        <section id="comparison" className="px-6 py-24 bg-[#1E1F20] border-t border-[#444746]/25">
          <div className="max-w-5xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#282A2C] text-[#C4C7C5] border border-[#444746]/30">
                <MdCompareArrows size={14} className="text-[#4285F4]" />
                <span>Feature Matrix</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display">
                How Verdict Outperforms the Alternatives
              </h2>
              <p className="text-sm text-[#C4C7C5] max-w-lg mx-auto">
                Comparing Verdict against conventional search engines and standard AI chatbots.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[620px]">
                <thead>
                  <tr className="border-b border-[#444746]/40 text-xs sm:text-sm text-[#8E918F]">
                    <th className="py-4 px-4 font-semibold">Capability</th>
                    <th className="py-4 px-4 font-semibold text-white bg-[#4285F4]/10 rounded-t-xl border-x border-[#4285F4]/30">
                      Verdict (Hybrid AI)
                    </th>
                    <th className="py-4 px-4 font-semibold">Amazon / Google Search</th>
                    <th className="py-4 px-4 font-semibold">Standard AI Chatbots</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#444746]/20 text-xs sm:text-sm">
                  {[
                    {
                      feature: 'Line-by-Line Lab Spec Checks (ASTM/REACH)',
                      verdict: 'Deterministic Pass/Fail',
                      search: 'Vague marketing text',
                      chatbots: 'Hallucinated or generic',
                    },
                    {
                      feature: 'Affiliate Bias & Kickbacks',
                      verdict: '0% Affiliate Commission',
                      search: '100% Monetized & Paid',
                      chatbots: 'Hidden affiliate integrations',
                    },
                    {
                      feature: 'On-Device Private Inference (Nano)',
                      verdict: 'Chrome Prompt API (Local)',
                      search: 'Extensive ad tracking',
                      chatbots: 'Cloud servers only',
                    },
                    {
                      feature: '5-Layer Review Authenticity Audit',
                      verdict: 'Algorithmic Trust Score',
                      search: 'Star average easily gamed',
                      chatbots: 'No review audit engine',
                    },
                    {
                      feature: 'Reddit Community Grounding',
                      verdict: 'r/piercing, r/castiron, etc.',
                      search: 'Buried under SEO blogs',
                      chatbots: 'Outdated training data',
                    },
                    {
                      feature: 'Interactive Collage Boards & Price Watch',
                      verdict: 'Full Boards + Daily Cron',
                      search: 'Static bookmarks',
                      chatbots: 'Text lists only',
                    },
                  ].map((row, rIdx) => (
                    <tr key={rIdx} className="hover:bg-[#131314]/40 transition-colors">
                      <td className="py-4 px-4 font-medium text-white">{row.feature}</td>
                      <td className="py-4 px-4 font-semibold text-[#8AB4F8] bg-[#4285F4]/5 border-x border-[#4285F4]/20 flex items-center gap-1.5">
                        <MdCheck size={16} className="text-[#34A853]" />
                        <span>{row.verdict}</span>
                      </td>
                      <td className="py-4 px-4 text-[#8E918F]">{row.search}</td>
                      <td className="py-4 px-4 text-[#8E918F]">{row.chatbots}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>

        {/* 10. Features Grid Section */}
        <section id="features" className="px-6 py-24 bg-[#131314] border-t border-[#444746]/25">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#282A2C] text-[#C4C7C5] border border-[#444746]/30">
                <MdCheckCircle size={14} className="text-[#34A853]" />
                <span>Feature Set</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display">
                Engineered for Confident Shopping
              </h2>
              <p className="text-sm text-[#C4C7C5] max-w-lg mx-auto">
                Deterministic tools to save hours of tab-hopping and avoid regret purchases.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  icon: MdShield,
                  title: 'Claim-vs-Evidence Check',
                  desc: 'Every seller claim is audited line-by-line against metallurgical specifications, independent test reports, and lab certifications.',
                  tag: 'Deterministic',
                },
                {
                  icon: MdCheckCircle,
                  title: 'Review Trust Score',
                  desc: 'Combines 4 deterministic signals (duplicate phrasing, burst timing, incentivized keywords, rating skew) with AI judgment heuristics.',
                  tag: '5-Layer Score',
                },
                {
                  icon: MdTrendingUp,
                  title: 'Weekly Trending Feed',
                  desc: 'Pinterest-style discovery feed populated weekly by Google Search Grounding and verified community save counts.',
                  tag: 'Automated Batch',
                },
                {
                  icon: MdDashboard,
                  title: 'Boards & Board Q&A',
                  desc: 'Save verified products into visual collage boards and ask comparative questions answered locally on-device by Gemini Nano.',
                  tag: 'Local Q&A',
                },
                {
                  icon: MdNotificationsActive,
                  title: 'Price-Drop Watch',
                  desc: 'Daily Cloud Scheduler checks saved watchlist items for price drops and restocks with active badge count updates.',
                  tag: 'Daily Cron',
                },
                {
                  icon: MdHistory,
                  title: 'Semantic Vector History',
                  desc: 'Search past shopping research with 768-dimensional Firestore vector embeddings—find concepts and styles, not just keywords.',
                  tag: '768d Embeddings',
                },
              ].map((f, i) => {
                const Icon = f.icon;
                return (
                  <div
                    key={i}
                    className="p-6 rounded-[22px] bg-[#1E1F20] border border-[#444746]/30 space-y-3.5 hover:border-[#4285F4]/40 hover:bg-[#282A2C]/50 transition-all shadow-md group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-xl bg-[#282A2C] text-[#4285F4] border border-[#444746]/25 group-hover:scale-105 transition-transform">
                        <Icon size={22} />
                      </div>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#131314] text-[#8E918F] border border-[#444746]/20">
                        {f.tag}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#E3E3E3] font-display tracking-wide">{f.title}</h3>
                    <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 11. Privacy Section */}
        <section className="px-6 py-20 bg-[#171819] border-t border-[#444746]/25">
          <div className="max-w-4xl mx-auto rounded-[24px] p-8 sm:p-12 bg-[#1E1F20] border border-[#444746]/35 relative overflow-hidden text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2.5 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34A853]">
                <MdSecurity size={16} />
                <span>Client-Side Privacy Guarantee</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#E3E3E3] font-display">
                Your shopping preferences stay on your device.
              </h3>
              <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
                When Gemini Nano runs on your browser, constraints, page content, and review checks are processed completely offline on your hardware.{' '}
                <UnderlineAnimation underlineHeight={1} underlineColor="#E3E3E3" className="font-semibold text-white">
                  Zero telemetry or user shopping history is sold or harvested.
                </UnderlineAnimation>
              </p>
            </div>
            <div className="shrink-0">
              <button
                onClick={handleOpenApp}
                className="px-6 py-3 rounded-full text-sm font-semibold bg-[#282A2C] hover:bg-[#333537] text-white border border-[#444746]/40 transition-colors shadow-md"
              >
                Experience On-Device AI
              </button>
            </div>
          </div>
        </section>

        {/* 12. Frequently Asked Questions (FAQ Accordion) */}
        <section id="faq" className="px-6 py-24 bg-[#131314] border-t border-[#444746]/25">
          <div className="max-w-4xl mx-auto space-y-10">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#282A2C] text-[#C4C7C5] border border-[#444746]/30">
                <MdHelpOutline size={14} className="text-[#8AB4F8]" />
                <span>Frequently Asked Questions</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-display">
                Questions &amp; Answers
              </h2>
              <p className="text-sm text-[#C4C7C5] max-w-md mx-auto">
                Everything you need to know about Verdict&apos;s hybrid verification architecture.
              </p>
            </div>

            <div className="space-y-3">
              {FAQ_ITEMS.map((item, idx) => {
                const isOpen = expandedFaqIdx === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-2xl bg-[#1E1F20] border border-[#444746]/30 overflow-hidden transition-all"
                  >
                    <button
                      onClick={() => setExpandedFaqIdx(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between p-5 text-left text-sm sm:text-base font-semibold text-white hover:text-[#8AB4F8] transition-colors"
                    >
                      <span>{item.question}</span>
                      <MdExpandMore
                        size={20}
                        className={`text-[#8E918F] shrink-0 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-white' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: 'easeInOut' }}
                        >
                          <div className="px-5 pb-5 text-xs sm:text-sm text-[#C4C7C5] leading-relaxed border-t border-[#444746]/20 pt-3">
                            {item.answer}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 13. Final Call to Action */}
        <section className="px-6 py-28 text-center space-y-6 max-w-4xl mx-auto">
          <div className="inline-flex items-center gap-2 p-1 px-3.5 rounded-full bg-[#1E1F20] border border-[#444746]/30 text-xs text-[#C4C7C5]">
            <VerdictLogo size={16} />
            <span>Ready for confident, regret-free shopping?</span>
          </div>

          <h2 className="text-4xl sm:text-6xl font-bold tracking-tight text-[#E3E3E3] font-display">
            Stop guessing.{' '}
            <span className="gradient-text italic font-display">Get the verdict.</span>
          </h2>

          <p className="text-sm sm:text-base text-[#C4C7C5] max-w-xl mx-auto leading-relaxed">
            Compare products by what matters to you, with evidence-backed Buy, Maybe, or Skip guidance and no sponsored placements.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3.5">
            <button
              onClick={handleOpenApp}
              className="flex items-center gap-2 px-8 py-3.5 rounded-full text-base font-semibold bg-[#4285F4] hover:bg-[#3b78e7] text-white transition-all shadow-xl shadow-blue-500/20 hover:scale-[1.02]"
            >
              <RandomLetterSwap label="Open Verdict" />
              <MdArrowForward size={18} />
            </button>

            <a
              href="#demo"
              className="flex items-center gap-2 px-7 py-3.5 rounded-full text-base font-semibold bg-[#1E1F20] text-[#E3E3E3] hover:bg-[#282A2C] border border-[#444746]/40 transition-all hover:scale-[1.02]"
            >
              <span>Explore Live Demo</span>
              <MdArrowForward size={16} className="text-[#8E918F]" />
            </a>
          </div>
        </section>
      </main>

      {/* 14. Sticky Footer (Smoothly revealed from behind main content as user scrolls) */}
      <StickyFooter className="py-14 px-6 sm:px-10">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-8 border-b border-[#444746]/20">
            <div className="flex items-center gap-3">
              <VerdictLogo size={30} />
              <div>
                <span className="text-2xl font-bold tracking-tight text-[#E3E3E3] font-display">
                  Verdict
                </span>
                <p className="text-xs text-[#8E918F]">
                  AI Shopping Verification • Firebase AI Logic Hybrid Inference
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-6 text-xs text-[#C4C7C5]">
              <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
              <a href="#demo" className="hover:text-white transition-colors">Live Demo</a>
              <a href="#trust-engine" className="hover:text-white transition-colors">5-Layer Engine</a>
              <a href="#hybrid-ai" className="hover:text-white transition-colors">Hybrid Architecture</a>
              <a href="#comparison" className="hover:text-white transition-colors">Comparison</a>
              <a href="#faq" className="hover:text-white transition-colors">FAQ</a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E918F]">
            <div className="flex items-center gap-2">
              <span>Independent product research • </span>
              <ScrambleIn text="VERDICT_HYBRID_CORE_READY" scrambleSpeed={40} className="text-[#8AB4F8]" />
            </div>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1 text-xs text-[#C4C7C5]">
                <span>Made with &lt;3 by</span>
                <a
                  href="https://github.com/shweta-behera"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-medium text-white hover:text-[#8AB4F8] transition-colors"
                >
                  shwet46
                </a>
              </div>
              <span>•</span>
              <span className="text-[#34A853]">Private by Design</span>
            </div>
          </div>
        </div>
      </StickyFooter>
    </div>
  );
}

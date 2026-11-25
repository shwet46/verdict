import React, { useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { signInWithGoogle } from '@verdict/core';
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
  MdSearch,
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
} from 'react-icons/md';
import {
  AnimatedGradientSvg,
  VerticalCutReveal,
  RandomLetterSwap,
  TextRotate,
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
  { icon: MdAutoAwesome, text: 'Reddit r/piercing Consensus' },
  { icon: MdVerified, text: 'Deterministic Trust Score 93/100' },
  { icon: MdSecurity, text: 'Zero Amazon Affiliate Bias' },
  { icon: MdMemory, text: 'On-Device Chrome Prompt API' },
  { icon: MdCloudQueue, text: 'Google Search Grounding' },
  { icon: MdSpeed, text: 'Sub-second Local Nano Latency' },
];

export function LandingPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [btnHovered, setBtnHovered] = useState(false);
  const [activeDemoIdx, setActiveDemoIdx] = useState(0);
  const [expandedClaims, setExpandedClaims] = useState(false);

  // Initialize Lenis smooth scroll
  useLenis();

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

  const activeDemo = DEMO_SCENARIOS[activeDemoIdx];

  return (
    <div className="relative min-h-screen text-[#E3E3E3] bg-[#131314] overflow-x-hidden selection:bg-[#4285F4]/30 selection:text-white">
      {/* SVG filter for organic fluid effects */}
      <GooeySvgFilter id="verdict-gooey" strength={10} />

      {/* 1. Navigation */}
      <header className="sticky top-0 z-50 backdrop-blur-xl bg-[#131314]/85 border-b border-[#444746]/25 transition-all">
        <div className="flex items-center justify-between px-6 py-3.5 max-w-6xl mx-auto">
          <div
            className="flex items-center gap-2.5 cursor-pointer group"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <div className="p-1 rounded-xl bg-[#1E1F20] border border-[#444746]/30 group-hover:border-[#4285F4]/50 transition-colors">
              <VerdictLogo size={28} />
            </div>
            <span className="text-2xl font-bold tracking-tight gradient-text font-playfair">
              Verdict
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#C4C7C5]">
            <a href="#how-it-works" className="hover:text-white transition-colors">
              <UnderlineAnimation>How It Works</UnderlineAnimation>
            </a>
            <a href="#demo" className="hover:text-white transition-colors">
              <UnderlineAnimation>Live Demo</UnderlineAnimation>
            </a>
            <a href="#hybrid-ai" className="hover:text-white transition-colors">
              <UnderlineAnimation>Hybrid AI</UnderlineAnimation>
            </a>
            <a href="#features" className="hover:text-white transition-colors">
              <UnderlineAnimation>Features</UnderlineAnimation>
            </a>
            <a
              href="https://github.com/shweta-behera/verdict"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 hover:text-white transition-colors text-[#8E918F]"
            >
              <span>GitHub</span>
              <MdLaunch size={13} className="opacity-80" />
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <a
              href="https://github.com/shweta-behera/verdict/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-white border border-[#444746]/30 transition-all"
            >
              <RandomLetterSwap label="Add to Chrome" />
            </a>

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

      {/* Main Content Area */}
      <div className="relative z-10 bg-[#131314]">
        {/* 2. Hero Section (Sized to fit within 100vh) */}
        <section className="relative px-6 max-w-5xl mx-auto text-center flex flex-col justify-center items-center min-h-[calc(100vh-65px)] py-6 sm:py-8 gap-4 sm:gap-5">
          {/* Ambient Gemini moving gradient background */}
          <AnimatedGradientSvg
            colors={['#4285F4', '#9B72CB', '#D96570', '#1A73E8']}
            className="opacity-70"
          />

          {/* Hero Headline with Cormorant Garamond & VerticalCutReveal */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-bold tracking-tight leading-[1.12] max-w-3xl mx-auto font-playfair">
            <VerticalCutReveal
              splitBy="words"
              staggerDuration={0.06}
              className="justify-center"
              itemClassName="text-[#E3E3E3]"
            >
              Don&apos;t just shop.
            </VerticalCutReveal>{' '}
            <span className="gradient-text italic font-playfair block sm:inline-block">
              Get the verdict.
            </span>
          </h1>

          {/* Rotating sub-heading description */}
          <div className="text-sm sm:text-lg text-[#C4C7C5] max-w-xl mx-auto leading-relaxed">
            <span>AI shopping verification powered by </span>
            <span className="text-white font-medium">Gemini Nano on-device</span>
            <span> and </span>
            <span className="text-white font-medium">Gemini Flash in the cloud</span>.
            <div className="pt-1.5 text-xs sm:text-sm text-[#8E918F]">
              Verify seller claims against real evidence, score review authenticity, and get a clear{' '}
              <TextRotate
                texts={['Buy verdict.', 'Maybe verdict.', 'Skip verdict.']}
                rotationInterval={2200}
                className="font-bold text-[#8AB4F8]"
              />
            </div>
          </div>

          {/* Primary & Secondary CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              onClick={handleOpenApp}
              className="flex items-center gap-2 px-6 py-3 rounded-full text-xs sm:text-sm font-semibold bg-[#4285F4] hover:bg-[#3b78e7] text-white transition-all shadow-xl shadow-blue-500/20 hover:scale-[1.02]"
            >
              <RandomLetterSwap label="Open Verdict" />
              <MdArrowForward size={16} />
            </button>

            <a
              href="https://github.com/shweta-behera/verdict/releases"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 px-5 py-3 rounded-full text-xs sm:text-sm font-semibold bg-[#1E1F20] text-[#E3E3E3] hover:bg-[#282A2C] border border-[#444746]/40 transition-all hover:scale-[1.02]"
            >
              <span>Add to Chrome (MV3)</span>
              <MdLaunch size={14} className="text-[#8E918F]" />
            </a>
          </div>

          {/* Interactive-looking Gemini Input Pill Preview */}
          <div className="pt-2 sm:pt-3 max-w-xl w-full mx-auto">
            <div
              onClick={handleOpenApp}
              className="moving-gradient-border p-2.5 pl-3.5 rounded-[28px] border border-[#444746]/40 shadow-2xl flex items-center justify-between gap-3 cursor-pointer hover:border-[#4285F4]/60 transition-all group"
            >
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#C4C7C5] min-w-0">
                <div className="p-1 rounded-full bg-[#282A2C] text-[#8AB4F8] shrink-0">
                  <VerdictLogo size={16} />
                </div>
                <div className="truncate text-left">
                  <span className="text-[#8E918F] mr-1">&ldquo;</span>
                  <Typewriter
                    text={SEARCH_PROMPT_EXAMPLES}
                    speed={35}
                    deleteSpeed={18}
                    waitTime={2800}
                    className="text-[#E3E3E3] text-xs font-medium"
                  />
                  <span className="text-[#8E918F] ml-1">&rdquo;</span>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <div className="p-1.5 rounded-full text-[#8E918F] hover:text-white hover:bg-[#282A2C] transition-colors hidden sm:block">
                  <MdAddPhotoAlternate size={16} />
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-[#282A2C] text-[#C4C7C5] border border-[#444746]/30 font-medium hidden sm:inline">
                  Hybrid Auto
                </span>
                <div className="w-7 h-7 rounded-full bg-[#4285F4] flex items-center justify-center text-white group-hover:scale-105 transition-transform shadow-md">
                  <MdArrowForward size={14} />
                </div>
              </div>
            </div>
            <div className="pt-1.5 text-center text-[11px] text-[#8E918F]">
              Click to launch interactive prompt workspace
            </div>
          </div>

          {/* Rolling marquee ticker with verified evidence criteria */}
          <div className="w-full pt-3 sm:pt-5">
            <SimpleMarquee speed={30} pauseOnHover={true}>
              {TICKER_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1E1F20] border border-[#444746]/30 text-xs font-medium text-[#C4C7C5]"
                  >
                    <Icon size={13} className="text-[#4285F4]" />
                    <span>{item.text}</span>
                  </div>
                );
              })}
            </SimpleMarquee>
          </div>
        </section>

        {/* 3. The Problem Section */}
        <section className="px-6 py-20 bg-[#1E1F20] border-y border-[#444746]/25">
          <div className="max-w-4xl mx-auto text-center space-y-6">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#EA4335]/15 text-[#EA4335] border border-[#EA4335]/30">
              <MdSecurity size={14} />
              <span>The Online Shopping Minefield</span>
            </div>

            <h2 className="text-3xl sm:text-5xl font-bold text-[#E3E3E3] leading-tight font-playfair">
              <TextCursorProximity radius={100}>
                Hours of tab-hopping, fake reviews, &lsquo;stainless steel&rsquo; that isn&apos;t.
              </TextCursorProximity>
            </h2>

            <p className="text-sm sm:text-base text-[#C4C7C5] max-w-2xl mx-auto leading-relaxed">
              Online shopping has become choked with{' '}
              <TextHighlighter highlightColor="rgba(234, 67, 53, 0.25)">dropshipped junk</TextHighlighter>,
              sponsored listicles, and incentivized five-star ratings. Verdict cuts through the noise with{' '}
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
                <ul className="text-xs text-[#8E918F] space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-[#EA4335] font-bold">✕</span>
                    <span>Sponsored affiliate rankings prioritized over actual product quality</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#EA4335] font-bold">✕</span>
                    <span>Burst-timed incentivized reviews hiding alloy and longevity flaws</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#EA4335] font-bold">✕</span>
                    <span>Hidden shipping costs, missing return policies, and vague materials</span>
                  </li>
                </ul>
              </div>

              <div className="p-6 rounded-2xl bg-[#131314] border border-[#4285F4]/40 space-y-3 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-32 h-32 bg-[#4285F4]/10 rounded-full blur-2xl pointer-events-none" />
                <div className="flex items-center justify-between pb-2 border-b border-[#444746]/20">
                  <span className="text-sm font-bold text-[#4285F4]">The Verdict Way</span>
                  <span className="text-xs px-2 py-0.5 rounded bg-[#4285F4]/10 text-[#4285F4]">Zero Bias</span>
                </div>
                <ul className="text-xs text-[#C4C7C5] space-y-2">
                  <li className="flex items-start gap-2">
                    <span className="text-[#34A853] font-bold">✓</span>
                    <span>Line-by-line claim check grounded against metallurgical lab specs</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-[#34A853] font-bold">✓</span>
                    <span>Review trust score with 4 deterministic heuristics + AI judgment</span>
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

        {/* 4. How It Works Section */}
        <section id="how-it-works" className="px-6 py-24 max-w-5xl mx-auto space-y-12">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#282A2C] text-[#8AB4F8] border border-[#444746]/30">
              <MdCompareArrows size={14} />
              <span>Step-by-Step Transparency</span>
            </div>
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-playfair">
              How Verdict Works
            </h2>
            <p className="text-sm text-[#C4C7C5] max-w-md mx-auto">
              Four transparent steps from natural language question to verified verdict.
            </p>
          </div>

          {/* Interactive Stacking Cards component with step navigation */}
          <StackingCards items={HOW_IT_WORKS_CARDS} />
        </section>

        {/* 5. Professional Interactive Chatbot Demo & Compact Verdict Card Pop-up */}
        <section id="demo" className="px-6 py-20 bg-[#1E1F20] border-y border-[#444746]/25">
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[#34A853]/15 text-[#34A853] border border-[#34A853]/30">
                <MdCheckCircle size={14} />
                <span>Interactive Chatbot Preview</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold font-playfair">
                See The Verdict In Action
              </h2>
              <p className="text-xs sm:text-sm text-[#C4C7C5] max-w-md mx-auto">
                Select an example scenario to see how Verdict structures requirements and pops up verified claims.
              </p>
            </div>

            {/* Scenario Picker Pills */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {DEMO_SCENARIOS.map((sc, idx) => (
                <button
                  key={sc.id}
                  onClick={() => {
                    setActiveDemoIdx(idx);
                    setExpandedClaims(false);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all ${
                    idx === activeDemoIdx
                      ? 'bg-[#4285F4] text-white shadow-md shadow-blue-500/20'
                      : 'bg-[#131314] text-[#8E918F] hover:text-[#E3E3E3] border border-[#444746]/30'
                  }`}
                >
                  {sc.tabLabel}
                </button>
              ))}
            </div>

            {/* The Chatbot Window */}
            <div className="p-4 sm:p-6 rounded-[24px] bg-[#131314] border border-[#444746]/35 shadow-2xl space-y-4 max-w-[820px] mx-auto">
              {/* Window Header */}
              <div className="flex items-center justify-between pb-3 border-b border-[#444746]/20 text-xs text-[#8E918F]">
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#EA4335]/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#FBBC04]/60" />
                    <span className="w-2.5 h-2.5 rounded-full bg-[#34A853]/60" />
                  </div>
                  <span className="font-medium text-[#C4C7C5] ml-1">Verdict Adjudication</span>
                </div>
                <InferenceBadge source={activeDemo.inference} />
              </div>

              {/* User Prompt Message Bubble */}
              <div className="flex justify-end">
                <div className="px-4 py-2.5 rounded-2xl rounded-tr-sm bg-[#282A2C] text-xs sm:text-sm text-[#E3E3E3] max-w-[88%] border border-[#444746]/20 shadow-sm">
                  {activeDemo.userPrompt}
                </div>
              </div>

              {/* Assistant Message Status Stream */}
              <div className="flex items-center gap-2 text-xs text-[#8E918F] pt-1">
                <VerdictLogo size={16} />
                <span className="font-semibold text-white">Verdict AI</span>
                <span>• Adjudicated 3 claims against evidence</span>
              </div>

              {/* Compact, Professional Verdict Card Pop-up with Framer Motion */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeDemo.id}
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: -10 }}
                  transition={{ type: 'spring', damping: 24, stiffness: 280 }}
                  className="rounded-2xl p-4 bg-[#1E1F20] border border-[#444746]/35 shadow-xl space-y-3.5"
                >
                  {/* Card Header: 56x56 Thumb + Info + Compact Verdict Badge */}
                  <div className="flex items-start gap-3">
                    <img
                      src={activeDemo.product.imageUrl}
                      alt={activeDemo.product.title}
                      className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#444746]/25 bg-[#282A2C]"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="text-xs sm:text-sm font-semibold text-white line-clamp-1 leading-snug">
                          {activeDemo.product.title}
                        </h4>
                        <span
                          className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                            activeDemo.verdict === 'Buy'
                              ? 'bg-[#34A853]/15 text-[#34A853] border border-[#34A853]/30'
                              : activeDemo.verdict === 'Maybe'
                              ? 'bg-[#FBBC04]/15 text-[#FBBC04] border border-[#FBBC04]/30'
                              : 'bg-[#EA4335]/15 text-[#EA4335] border border-[#EA4335]/30'
                          }`}
                        >
                          {activeDemo.verdict === 'Buy' && <MdCheckCircle size={13} />}
                          {activeDemo.verdict === 'Maybe' && <MdWarning size={13} />}
                          {activeDemo.verdict === 'Skip' && <MdCancel size={13} />}
                          <span>{activeDemo.verdict.toUpperCase()}</span>
                        </span>
                      </div>

                      <div className="flex items-center gap-2 text-[11px] text-[#8E918F] pt-0.5">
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
                  <p className="text-xs text-[#C4C7C5] leading-relaxed italic border-l-2 border-[#4285F4] pl-2.5 py-0.5">
                    &ldquo;{activeDemo.rationale}&rdquo;
                  </p>

                  {/* Requirement Chips Bar */}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {activeDemo.chips.map((chip, cIdx) => (
                      <span
                        key={cIdx}
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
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
                  <div className="flex items-center justify-between pt-2 border-t border-[#444746]/20 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-[#8E918F]">Trust Score:</span>
                      <div className="w-16 h-1.5 rounded-full bg-[#333537] overflow-hidden">
                        <div
                          className="h-full rounded-full"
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
                        className="text-[11px] font-bold"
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
                      className="inline-flex items-center gap-1 text-[11px] text-[#8AB4F8] hover:underline"
                    >
                      <span>{expandedClaims ? 'Hide Claims' : 'Inspect Claims (3)'}</span>
                      {expandedClaims ? <MdExpandLess size={14} /> : <MdExpandMore size={14} />}
                    </button>
                  </div>

                  {/* Expandable Claims Table */}
                  {expandedClaims && (
                    <div className="pt-2 space-y-2 border-t border-[#444746]/20 text-[11px]">
                      {activeDemo.claims.map((claim, idx) => (
                        <div key={idx} className="p-2 rounded-lg bg-[#131314] space-y-1 border border-[#444746]/20">
                          <div className="flex items-center justify-between font-semibold">
                            <span className="text-white">{claim.requirement}</span>
                            <span
                              className={`uppercase text-[10px] ${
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
                          <div className="text-[#C4C7C5] text-[10px] pl-1.5 border-l border-[#444746]/40">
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
                      className="inline-flex items-center gap-1 text-[11px] text-[#8E918F] hover:text-white transition-colors"
                    >
                      <MdBookmarkAdd size={14} />
                      <span>Save to Board</span>
                    </button>

                    <button
                      onClick={handleOpenApp}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#4285F4] hover:bg-[#3b78e7] text-white transition-colors"
                    >
                      <span>Open Listing</span>
                      <MdLaunch size={11} />
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </section>

        {/* 6. Hybrid AI Explainer Section */}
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
            <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-playfair">
              Hybrid Inference Engine
            </h2>
            <p className="text-sm text-[#C4C7C5] max-w-xl mx-auto leading-relaxed">
              Private on-device Gemini Nano when your browser supports it. Seamless cloud Gemini 3.8 Flash when it needs live Google Search grounding or heavy image synthesis.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* On-Device Card */}
            <div className="p-7 rounded-[20px] bg-[#1E1F20] border border-[#444746]/30 space-y-4 hover:border-[#4285F4]/50 transition-all shadow-xl group">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-[#282A2C] text-[#4285F4] border border-[#444746]/25 group-hover:scale-105 transition-transform">
                  <MdMemory size={28} />
                </div>
                <InferenceBadge source="ON_DEVICE" />
              </div>

              <h3 className="text-xl font-bold text-[#E3E3E3] font-playfair tracking-wide">
                On-Device Gemini Nano
              </h3>
              <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
                Runs directly inside Chrome Desktop via the W3C Prompt API. Zero token costs, sub-second latency, and complete privacy: your shopping habits and page reading never leave your device.
              </p>

              <div className="pt-2 border-t border-[#444746]/20 space-y-2">
                <div className="text-[11px] font-bold text-[#8E918F] uppercase tracking-wider">
                  Handled Locally on CPU/NPU
                </div>
                <ul className="text-xs text-[#C4C7C5] space-y-1.5">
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
            <div className="p-7 rounded-[20px] bg-[#1E1F20] border border-[#444746]/30 space-y-4 hover:border-[#9B72CB]/50 transition-all shadow-xl group">
              <div className="flex items-center justify-between">
                <div className="p-3 rounded-xl bg-[#282A2C] text-[#9B72CB] border border-[#444746]/25 group-hover:scale-105 transition-transform">
                  <MdCloudQueue size={28} />
                </div>
                <InferenceBadge source="IN_CLOUD" />
              </div>

              <h3 className="text-xl font-bold text-[#E3E3E3] font-playfair tracking-wide">
                Cloud Gemini 3.8 Flash
              </h3>
              <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
                Seamlessly steps in when web search grounding or heavy multimodal image analysis is required. Backed by real-time Google Search Grounding for live store prices and listings.
              </p>

              <div className="pt-2 border-t border-[#444746]/20 space-y-2">
                <div className="text-[11px] font-bold text-[#8E918F] uppercase tracking-wider">
                  Handled in Cloud with Grounding
                </div>
                <ul className="text-xs text-[#C4C7C5] space-y-1.5">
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

        {/* 7. Features Grid Section */}
        <section id="features" className="px-6 py-24 bg-[#1E1F20] border-t border-[#444746]/25">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#282A2C] text-[#C4C7C5] border border-[#444746]/30">
                <MdCheckCircle size={14} className="text-[#34A853]" />
                <span>Feature Set</span>
              </div>
              <h2 className="text-3xl sm:text-5xl font-bold tracking-tight font-playfair">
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
                    className="p-6 rounded-[20px] bg-[#131314] border border-[#444746]/30 space-y-3.5 hover:border-[#4285F4]/40 hover:bg-[#1E1F20]/50 transition-all shadow-md group"
                  >
                    <div className="flex items-center justify-between">
                      <div className="p-2.5 rounded-xl bg-[#1E1F20] text-[#4285F4] border border-[#444746]/25 group-hover:bg-[#282A2C] transition-colors">
                        <Icon size={22} />
                      </div>
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#282A2C] text-[#8E918F] border border-[#444746]/20">
                        {f.tag}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-[#E3E3E3] font-playfair tracking-wide">{f.title}</h3>
                    <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">{f.desc}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* 8. Privacy Section */}
        <section className="px-6 py-16 bg-[#131314] border-t border-[#444746]/25">
          <div className="max-w-4xl mx-auto rounded-[24px] p-8 sm:p-10 bg-[#1E1F20] border border-[#444746]/35 relative overflow-hidden text-center sm:text-left flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#34A853]">
                <MdSecurity size={16} />
                <span>Client-Side Privacy Guarantee</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-[#E3E3E3] font-playfair">
                Your shopping preferences stay on your device.
              </h3>
              <p className="text-xs sm:text-sm text-[#C4C7C5] leading-relaxed">
                When Gemini Nano runs on your browser, constraints, page content, and review checks are processed completely offline on your hardware.{' '}
                <UnderlineAnimation className="font-semibold text-white">
                  Zero telemetry or user tracking is sold or harvested.
                </UnderlineAnimation>
              </p>
            </div>
            <div className="shrink-0">
              <button
                onClick={handleOpenApp}
                className="px-6 py-3 rounded-full text-sm font-semibold bg-[#282A2C] hover:bg-[#333537] text-white border border-[#444746]/40 transition-colors shadow"
              >
                Experience On-Device AI
              </button>
            </div>
          </div>
        </section>

        {/* 9. Final Call to Action */}
        <section className="px-6 py-24 text-center space-y-6 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 p-1 px-3 rounded-full bg-[#1E1F20] border border-[#444746]/30 text-xs text-[#C4C7C5]">
            <VerdictLogo size={16} />
            <span>Ready for confident, regret-free shopping?</span>
          </div>

          <h2 className="text-4xl sm:text-6xl font-bold tracking-tight text-[#E3E3E3] font-playfair">
            Stop guessing.{' '}
            <span className="gradient-text italic font-playfair">Get the verdict.</span>
          </h2>

          <p className="text-sm sm:text-base text-[#C4C7C5] max-w-xl mx-auto leading-relaxed">
            Free and open-source under Apache-2.0. No paywalls, no affiliate bias, no sponsored placements.
          </p>

          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={handleOpenApp}
              className="flex items-center gap-2 px-8 py-3.5 rounded-full text-base font-semibold bg-[#4285F4] hover:bg-[#3b78e7] text-white transition-all shadow-xl shadow-blue-500/20 hover:scale-[1.02]"
            >
              <RandomLetterSwap label="Launch Verdict" />
              <MdArrowForward size={18} />
            </button>

            <a
              href="https://github.com/shweta-behera/verdict"
              target="_blank"
              rel="noopener noreferrer"
              className="px-6 py-3.5 rounded-full text-base font-semibold bg-[#1E1F20] text-[#C4C7C5] hover:text-white hover:bg-[#282A2C] border border-[#444746]/40 transition-all"
            >
              Star on GitHub
            </a>
          </div>
        </section>
      </div>

      {/* 10. Sticky Footer (Revealed from behind main content as user scrolls) */}
      <StickyFooter className="py-12 px-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6 pb-8 border-b border-[#444746]/20">
            <div className="flex items-center gap-3">
              <div className="p-1 rounded-xl bg-[#1E1F20] border border-[#444746]/30">
                <VerdictLogo size={28} />
              </div>
              <div>
                <span className="text-xl font-bold tracking-tight text-[#E3E3E3] font-playfair">
                  Verdict
                </span>
                <p className="text-xs text-[#8E918F]">
                  AI Shopping Verification • Firebase AI Logic Hybrid Inference
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 text-xs text-[#C4C7C5]">
              <a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a>
              <a href="#demo" className="hover:text-white transition-colors">Live Demo</a>
              <a href="#hybrid-ai" className="hover:text-white transition-colors">Hybrid Architecture</a>
              <a href="#features" className="hover:text-white transition-colors">Features</a>
              <a
                href="https://github.com/shweta-behera/verdict"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-white transition-colors"
              >
                GitHub Repository
              </a>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#8E918F]">
            <div className="flex items-center gap-2">
              <span>Apache-2.0 License • Open Source • </span>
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

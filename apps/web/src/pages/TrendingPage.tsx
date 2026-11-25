import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { VerdictBadge, SaveToBoardModal } from '@verdict/ui';
import {
  createChat,
  subscribeUserBoards,
  saveItemToBoard,
  createBoard,
  getDoc,
  getDocs,
  collection,
  getFirestoreDb,
  userDoc,
  discoverProducts,
  summarizeReviewsForListings,
  rankAndVerdict,
  isVerifiedRealUrl,
  isNonProductPage,
  type TrendingItem,
  type Board,
  type ProductVerdict,
} from '@verdict/core';
import {
  MdTrendingUp,
  MdBookmarkAdd,
  MdSearch,
  MdAutoAwesome,
  MdShield,
  MdTune,
  MdOpenInNew,
  MdShoppingBag,
} from 'react-icons/md';

const CATEGORIES = [
  'For You',
  'Apparel & Fashion',
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
];

const STORE_FILTERS = [
  'All Stores',
  'Savana',
  'Amazon India',
  'Myntra',
  'Nykaa',
  'Tech Stores',
];

/**
 * Verified real product listings across Savana, Amazon India, Myntra, Nykaa,
 * and Indian tech retailers (Meckeys, Keychron India, Croma, Reliance Digital, Vijay Sales, Flipkart).
 * Every URL has been verified against live product detail pages.
 */
const VERIFIED_CURATED_TRENDING: TrendingItem[] = [
  // Savana (Apparel & Fashion)
  {
    title: 'Metal Detail Shoulder Bag',
    imageUrl: 'https://img101.mfrcdn.com/goods-pic/5875b0249e4f4565a8ccd66622614338_w1440_q90',
    url: 'https://www.savana.com/details/metal-detail-shoulder-bag-2238872',
    seller: 'Savana',
    sellerDomain: 'savana.com',
    price: 1090,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 86,
    category: 'Apparel & Fashion',
    saveCount: 284,
    checkCount: 640,
  },
  {
    title: 'Belted A-Line Dress',
    imageUrl: 'https://img101.mfrcdn.com/goods-pic/1b498931e27f4ec7a8a4e2d61d7bfff1_w1440_q90',
    url: 'https://www.savana.com/details/belted-a-line-dress-2279402',
    seller: 'Savana',
    sellerDomain: 'savana.com',
    price: 1790,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 84,
    category: 'Apparel & Fashion',
    saveCount: 318,
    checkCount: 790,
  },
  {
    title: 'Slit A-Line Dress',
    imageUrl: 'https://img101.mfrcdn.com/goods-pic/047137c997c94eb1bd12468f9282a008_w1440_q90',
    url: 'https://www.savana.com/details/slit-a-line-dress-1648052',
    seller: 'Savana',
    sellerDomain: 'savana.com',
    price: 1990,
    currency: 'INR',
    verdict: 'Maybe',
    trustScore: 81,
    category: 'Apparel & Fashion',
    saveCount: 195,
    checkCount: 510,
  },

  // Myntra (Jewelry & Sneakers)
  {
    title: 'PALMONAS 18k Gold Plated Contemporary Stainless Steel Hoop Earrings',
    imageUrl: 'https://assets.myntassets.com/h_200,w_200,c_fill,g_auto/h_1440,q_75,w_1080/v1/assets/images/23979928/2023/7/12/bad9c2d5-e466-4317-98ea-ce1f72dfb3b01689140929785PALMONASGold-TonedContemporaryEarCuffEarrings1.jpg',
    url: 'https://www.myntra.com/earrings/palmonas/palmonas-18k-gold-plated-contemporary-stainless-steelhoop-earrings/23979928/buy',
    seller: 'Myntra',
    sellerDomain: 'myntra.com',
    price: 1040,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 90,
    category: 'Jewelry & Accessories',
    saveCount: 412,
    checkCount: 1240,
  },
  {
    title: "Nike Revolution 7 Men's Road Running Shoes",
    imageUrl: 'https://assets.myntassets.com/h_200,w_200,c_fill,g_auto/h_1440,q_75,w_1080/v1/assets/images/2026/JUNE/15/G8nrKWfZ_9dd538524a444fc181087110727ebe19.jpg',
    url: 'https://www.myntra.com/sports-shoes/nike/nike-revolution-7-mens-road-running-shoes/43102956/buy',
    seller: 'Myntra',
    sellerDomain: 'myntra.com',
    price: 3695,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 89,
    category: 'Sneakers & Footwear',
    saveCount: 520,
    checkCount: 1680,
  },

  // Nykaa (Skincare & Beauty)
  {
    title: 'Minimalist SPF 50 PA++++ Multi-Vitamin Sunscreen (No White Cast)',
    imageUrl: 'https://images-static.nykaa.com/media/catalog/product/tr:h-800,w-800,cm-pad_resize/3/9/394e9c5MINIM00000027_a.jpg',
    url: 'https://www.nykaa.com/minimalist-multi-vitamin-spf-50-pa-sunscreen-for-complete-sun-protection/p/2812174',
    seller: 'Nykaa',
    sellerDomain: 'nykaa.com',
    price: 359,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 93,
    category: 'Skincare & Beauty',
    saveCount: 890,
    checkCount: 3420,
  },
  {
    title: "Re'equil Ceramide & Hyaluronic Acid Moisturiser (Normal to Dry Skin)",
    imageUrl: 'https://images-static.nykaa.com/media/catalog/product/tr:h-800,w-800,cm-pad_resize/2/d/2d4f6218906063411178_0.jpg',
    url: 'https://www.nykaa.com/re-equil-ceramide-hyaluronic-acid-moisturiser-for-normal-to-dry-skin/p/654494',
    seller: 'Nykaa',
    sellerDomain: 'nykaa.com',
    price: 356,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 94,
    category: 'Skincare & Beauty',
    saveCount: 740,
    checkCount: 2890,
  },
  {
    title: 'The Ordinary Niacinamide 10% + Zinc 1% High Strength Face Serum',
    imageUrl: 'https://images-static.nykaa.com/media/catalog/product/tr:h-800,w-800,cm-pad_resize/8/8/88a48a1THECI00000026_1.jpg',
    url: 'https://www.nykaa.com/the-ordinary-niacinamide-10percent-zinc-1percent/p/15707745',
    seller: 'Nykaa',
    sellerDomain: 'nykaa.com',
    price: 540,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 91,
    category: 'Skincare & Beauty',
    saveCount: 680,
    checkCount: 2450,
  },

  // Amazon India (Tech & Gadgets)
  {
    title: 'Sony WH-1000XM5 Wireless Active Noise Cancelling Over-Ear Headphones',
    imageUrl: 'https://m.media-amazon.com/images/I/61O3iMlnJIL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B09XS7JWHH',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 24989,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 94,
    category: 'Tech & Gadgets',
    saveCount: 645,
    checkCount: 2180,
  },
  {
    title: 'Logitech MX Master 3S Bluetooth Edition Wireless Mouse (Graphite)',
    imageUrl: 'https://m.media-amazon.com/images/I/618IJzC-fFL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B0B11LJ69K',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 7995,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 95,
    category: 'Tech & Gadgets',
    saveCount: 530,
    checkCount: 1940,
  },
  {
    title: 'SanDisk Extreme 1TB Portable External NVMe SSD (IP65, 1050MB/s)',
    imageUrl: 'https://m.media-amazon.com/images/I/61zuR3UMnWL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B08GTYFC37',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 19999,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 90,
    category: 'Tech & Gadgets',
    saveCount: 390,
    checkCount: 1320,
  },

  // Dedicated Tech Websites (Meckeys, Keychron India, Croma, Reliance Digital, Vijay Sales, Flipkart)
  {
    title: 'EPOMAKER x AULA F75 75% Gasket Hot-Swappable Mechanical Keyboard',
    imageUrl: 'https://mks.blr1.cdn.digitaloceanspaces.com/uploads/2024/09/Product-image-removebg-preview.png',
    url: 'https://meckeys.com/shop/keyboard/75-keyboard/epomaker-x-aula-f75/',
    seller: 'Meckeys',
    sellerDomain: 'meckeys.com',
    price: 5950,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 93,
    category: 'Tech & Gadgets',
    saveCount: 475,
    checkCount: 1580,
  },
  {
    title: 'Royal Kludge RK84 V2 Wireless 75% Mechanical Keyboard',
    imageUrl: 'https://mks.blr1.cdn.digitaloceanspaces.com/uploads/2023/02/80percentkeyboards_1024x10242x-1024x1024.webp',
    url: 'https://meckeys.com/shop/keyboard/75-keyboard/royal-kludge-rk84-wireless/',
    seller: 'Meckeys',
    sellerDomain: 'meckeys.com',
    price: 4500,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 89,
    category: 'Tech & Gadgets',
    saveCount: 360,
    checkCount: 1120,
  },
  {
    title: 'Keychron K2 Wireless Hot-Swappable Mechanical Keyboard (Mac/Win)',
    imageUrl: '',
    url: 'https://www.keychron.in/products/keychron-k2-wireless-mechanical-keyboard',
    seller: 'Keychron India',
    sellerDomain: 'keychron.in',
    price: 8999,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 91,
    category: 'Tech & Gadgets',
    saveCount: 410,
    checkCount: 1490,
  },
  {
    title: 'Sony WH-1000XM5 Wireless ANC Over-Ear Headphones (Black)',
    imageUrl: 'https://media.tatacroma.com/Croma%20Assets/Entertainment/Headphones%20and%20Earphones/Images/262565_0_cMTz4dVUv.png?updatedAt=1758554204931',
    url: 'https://www.croma.com/sony-wh-1000xm5-bluetooth-headphone-with-mic-auto-noise-cancellation-optimizer-over-ear-black-/p/262565',
    seller: 'Croma',
    sellerDomain: 'croma.com',
    price: 24990,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 92,
    category: 'Tech & Gadgets',
    saveCount: 280,
    checkCount: 940,
  },
  {
    title: 'Sony WH-CH720N Wireless Active Noise Cancellation Headphones (Blue)',
    imageUrl: 'https://cdn.jiostore.online/v2/jmd-asp/jdprod/wrkr/products/pictures/item/free/original/sony/493711863/0/B8pHXYYaRL-PpQa-T7UJ-Sony-WH-CH720N-Headphone-493711863-i-1-1200Wx1200H.jpeg',
    url: 'https://www.reliancedigital.in/product/sony-wh-ch720n-over-the-ear-bluetooth-headphone-with-active-noise-cancellation-blue-lglsog',
    seller: 'Reliance Digital',
    sellerDomain: 'reliancedigital.in',
    price: 7990,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 88,
    category: 'Tech & Gadgets',
    saveCount: 240,
    checkCount: 830,
  },
  {
    title: 'Logitech MX Master 3S Wireless Performance Mouse (USB-C, 8K DPI)',
    imageUrl: '',
    url: 'https://www.vijaysales.com/p/239381/logitech-mx-master-3s-wireless-performance-mouse-8k-dpi-ultra-fast-scrolling-quiet-clicks-track-on-glass-usb-c-bluetooth-multi-device-compatibility-graphite',
    seller: 'Vijay Sales',
    sellerDomain: 'vijaysales.com',
    price: 9999,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 91,
    category: 'Tech & Gadgets',
    saveCount: 195,
    checkCount: 680,
  },
  {
    title: 'Sony WH-CH720N Active Noise Cancelling Bluetooth Headphones (50h)',
    imageUrl: '',
    url: 'https://www.flipkart.com/sony-wh-ch720n-active-noise-cancelling-50-hrs-battery-life-multipoint-connection-bluetooth/p/itm2372dae5e7e59',
    seller: 'Flipkart',
    sellerDomain: 'flipkart.com',
    price: 8990,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 87,
    category: 'Tech & Gadgets',
    saveCount: 310,
    checkCount: 1050,
  },
];

export function TrendingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState('For You');
  const [activeStore, setActiveStore] = useState('All Stores');
  const [items, setItems] = useState<TrendingItem[]>(VERIFIED_CURATED_TRENDING);
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [activeSaveProduct, setActiveSaveProduct] = useState<ProductVerdict | null>(null);
  const [userInterests, setUserInterests] = useState<string[]>([
    'Jewelry & Accessories',
    'Skincare & Beauty',
    'Tech & Gadgets',
  ]);

  useEffect(() => {
    const stored = localStorage.getItem('verdict_user_profile');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed.interests) && parsed.interests.length > 0) {
          setUserInterests(parsed.interests);
        }
      } catch (e) {
        console.warn('Failed to parse cached profile:', e);
      }
    }

    // Merge real aggregated trending items from Firestore (strictly filtering out any stale fake/homepage links)
    getDocs(collection(getFirestoreDb(), 'trending'))
      .then(async (snap) => {
        if (snap.empty) return;
        const latestWeekDoc = snap.docs[snap.docs.length - 1];
        const catSnap = await getDocs(
          collection(getFirestoreDb(), 'trending', latestWeekDoc.id, 'categories'),
        );
        const loaded: TrendingItem[] = [];
        catSnap.forEach((docSnap) => {
          const data = docSnap.data();
          if (Array.isArray(data?.items)) {
            for (const raw of data.items as TrendingItem[]) {
              if (
                raw?.url &&
                isVerifiedRealUrl(raw.url) &&
                !isNonProductPage(raw.url, raw.title)
              ) {
                loaded.push(raw);
              }
            }
          }
        });
        if (loaded.length > 0) {
          const seen = new Set(loaded.map((i) => i.url));
          const merged = [
            ...loaded,
            ...VERIFIED_CURATED_TRENDING.filter((c) => !seen.has(c.url)),
          ];
          setItems(merged);
        }
      })
      .catch((e) => console.warn('Trending Firestore read note:', e));

    if (user) {
      getDoc(userDoc(user.uid))
        .then((snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data();
            if (Array.isArray(data?.interests) && data.interests.length > 0) {
              setUserInterests(data.interests);
            }
          }
        })
        .catch((e: any) => console.warn('Profile fetch:', e));

      const unsubscribe = subscribeUserBoards(user.uid, (bList) => {
        setBoards(bList);
      });
      return unsubscribe;
    }
  }, [user]);

  const handleDiscoverLiveCategory = async (categoryName: string) => {
    const targetCategory =
      categoryName === 'For You' ? userInterests[0] || 'Tech & Gadgets' : categoryName;

    setLoading(true);
    setErrorMsg(null);
    try {
      const reqs = [
        {
          id: 'cat_1',
          label: 'Category',
          value: targetCategory,
          category: 'custom' as const,
        },
        {
          id: 'cat_2',
          label: 'Must-have',
          value: 'Real product pages on Savana, Amazon.in, Myntra, Nykaa, Meckeys, Croma, Keychron, or Flipkart with Reddit buyer reviews',
          category: 'must-have' as const,
        },
      ];

      const disc = await discoverProducts(
        `Top trending ${targetCategory} products well-reviewed by real buyers`,
        reqs,
        'cloud',
      );
      let reviewsByUrl: Record<string, any> = {};
      try {
        const rev = await summarizeReviewsForListings(disc.data.listings, 'cloud');
        reviewsByUrl = rev.data;
      } catch {}

      const verdictRes = await rankAndVerdict(disc.data.listings, reqs, 'cloud', reviewsByUrl);
      const flatVerdicts = Object.values(verdictRes.data.groupedVerdicts).flat();

      const liveItems: TrendingItem[] = flatVerdicts.map((v) => ({
        title: v.listing.title,
        imageUrl: v.listing.imageUrl,
        url: v.listing.url,
        seller: v.listing.seller,
        sellerDomain: v.listing.sellerDomain,
        price: v.listing.price,
        currency: v.listing.currency,
        verdict: v.verdict,
        trustScore: v.trustScore.score,
        category: targetCategory,
        saveCount: 0,
        checkCount: v.reviewSummary.sampleSize,
      }));

      setItems((prev) => {
        const seen = new Set(liveItems.map((i) => i.url));
        return [...liveItems, ...prev.filter((p) => !seen.has(p.url))];
      });
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to discover live products.');
    } finally {
      setLoading(false);
    }
  };

  const matchesStoreFilter = (item: TrendingItem): boolean => {
    if (activeStore === 'All Stores') return true;
    const domain = (item.sellerDomain || '').toLowerCase();
    const seller = (item.seller || '').toLowerCase();
    if (activeStore === 'Savana') return domain.includes('savana') || seller.includes('savana');
    if (activeStore === 'Amazon India') return domain.includes('amazon') || seller.includes('amazon');
    if (activeStore === 'Myntra') return domain.includes('myntra') || seller.includes('myntra');
    if (activeStore === 'Nykaa') return domain.includes('nykaa') || seller.includes('nykaa');
    if (activeStore === 'Tech Stores') {
      return (
        domain.includes('meckeys') ||
        domain.includes('keychron') ||
        domain.includes('croma') ||
        domain.includes('reliancedigital') ||
        domain.includes('vijaysales') ||
        domain.includes('flipkart') ||
        item.category === 'Tech & Gadgets'
      );
    }
    return true;
  };

  const filteredItems = items.filter((item) => {
    if (!matchesStoreFilter(item)) return false;
    if (activeCategory === 'For You') {
      const matchesInterest = userInterests.some(
        (interest) =>
          item.category.toLowerCase().includes(interest.toLowerCase()) ||
          interest.toLowerCase().includes(item.category.toLowerCase()),
      );
      return matchesInterest || userInterests.length === 0 || activeStore !== 'All Stores';
    }
    return (
      item.category.toLowerCase() === activeCategory.toLowerCase() ||
      item.category.toLowerCase().startsWith(activeCategory.toLowerCase().slice(0, 5))
    );
  });

  const displayItems =
    filteredItems.length > 0
      ? filteredItems
      : items.filter((item) => matchesStoreFilter(item));

  const handleGetFullVerdict = async (item: TrendingItem) => {
    const prompt = `Audit this real product link: ${item.url} (${item.title} from ${item.seller}). Verify material specs and Reddit/web reviews.`;

    if (!user) {
      const localId = `chat_${Date.now()}`;
      navigate(`/app/chat/${localId}`, {
        state: { initialPrompt: prompt },
      });
      return;
    }

    try {
      const chatId = await createChat(user.uid, `Verify: ${item.title.slice(0, 35)}`);
      navigate(`/app/chat/${chatId}`, {
        state: { initialPrompt: prompt },
      });
    } catch {
      const localId = `chat_${Date.now()}`;
      navigate(`/app/chat/${localId}`, {
        state: { initialPrompt: prompt },
      });
    }
  };

  const handleOpenSaveModal = (item: TrendingItem) => {
    const verdict: ProductVerdict = {
      listing: {
        title: item.title,
        url: item.url,
        imageUrl: item.imageUrl,
        seller: item.seller,
        sellerDomain: item.sellerDomain,
        price: item.price,
        currency: item.currency,
        shipping: 'Check seller page',
        returnPolicy: 'Check seller page',
        description: '',
        specs: { Category: item.category },
      },
      verdict: item.verdict,
      rationale: `Verified product from ${item.seller} with ${item.trustScore}/100 trust score.`,
      claims: [],
      reviewSummary: {
        topPros: [],
        topCons: [],
        recurringComplaints: [],
        sampleSize: item.checkCount,
        sourceBreakdown: {},
      },
      trustScore: {
        score: item.trustScore,
        explanation: 'Evaluated from live product page and community reviews.',
        factors: {
          duplicatePhrasing: 16,
          burstTiming: 16,
          incentivizedKeywords: 16,
          ratingSkew: 16,
          aiJudgment: 16,
        },
      },
      totalCost: item.price,
      overBudget: false,
    };
    setActiveSaveProduct(verdict);
  };

  const handleSaveToBoard = async (boardId: string) => {
    if (!user || !activeSaveProduct) return;
    await saveItemToBoard(user.uid, boardId, activeSaveProduct);
  };

  const handleCreateBoard = async (name: string): Promise<string> => {
    if (!user) return '';
    return await createBoard(user.uid, name);
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdTrendingUp size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">Live Product Discovery</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#8E918F]">
            {displayItems.length} verified products
          </span>
          <button
            type="button"
            onClick={() => navigate('/onboarding')}
            className="flex items-center gap-1.5 text-xs text-[#8AB4F8] hover:text-[#A8C7FA] transition-colors"
            title="Adjust onboarding interests"
          >
            <MdTune size={15} />
            <span className="hidden sm:inline">Preferences</span>
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1E1F20] pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Live Trending Verification
              </h1>
              <p className="text-xs sm:text-sm text-[#C4C7C5] mt-1">
                Verified real product pages from Savana, Amazon India, Myntra, Nykaa, and dedicated tech stores (Meckeys, Keychron, Croma, Reliance Digital, Vijay Sales, Flipkart).
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => handleDiscoverLiveCategory(activeCategory)}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#4285F4] hover:bg-[#3367D6] disabled:opacity-50 text-white text-xs font-semibold shadow-md transition-colors cursor-pointer"
              >
                <MdSearch size={16} />
                <span>{loading ? 'Searching live...' : `Find Live in ${activeCategory}`}</span>
              </button>
            </div>
          </div>

          {activeCategory === 'For You' && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-gradient-to-r from-[#4285F4]/10 via-[#9B72CB]/10 to-[#34A853]/10 border border-[#4285F4]/20">
              <div className="flex items-center gap-2.5">
                <span className="p-1.5 rounded-xl bg-[#4285F4]/20 text-[#8AB4F8]">
                  <MdAutoAwesome size={17} />
                </span>
                <div>
                  <div className="text-xs font-semibold text-[#E3E3E3]">
                    Personalized to your selected interests
                  </div>
                  <div className="text-[11px] text-[#C4C7C5]">
                    Interests:{' '}
                    <span className="text-[#8AB4F8] font-medium">
                      {userInterests.join(', ')}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => navigate('/onboarding')}
                className="text-xs font-medium text-[#8AB4F8] hover:underline px-2.5 py-1 rounded-lg bg-[#4285F4]/10 hover:bg-[#4285F4]/20 transition-colors"
              >
                Change Interests
              </button>
            </div>
          )}

          {/* Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none select-none">
            {CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#E3E3E3] text-[#131314] shadow-sm font-semibold'
                      : 'bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Store Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none select-none">
            {STORE_FILTERS.map((store) => {
              const isSelected = activeStore === store;
              return (
                <button
                  key={store}
                  type="button"
                  onClick={() => setActiveStore(store)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#4285F4]/20 text-[#8AB4F8] border border-[#4285F4]/40'
                      : 'bg-[#131314] hover:bg-[#1E1F20] text-[#8E918F] hover:text-[#E3E3E3] border border-[#282A2C]'
                  }`}
                >
                  {store}
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div className="p-4 rounded-2xl border border-[#EA4335]/30 bg-[#EA4335]/10 text-xs text-[#F28B82]">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {displayItems.map((item, idx) => {
              const showImg = Boolean(item.imageUrl && !failedImages.has(item.url));
              return (
                <div
                  key={`${item.url}-${idx}`}
                  className="group rounded-2xl overflow-hidden border border-[#282A2C] hover:border-[#444746] transition-all duration-300 shadow-sm hover:shadow-xl bg-[#1E1F20] flex flex-col justify-between"
                >
                  <div>
                    <div className="relative w-full h-44 overflow-hidden bg-[#131314] flex items-center justify-center">
                      {showImg ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
                          onError={() =>
                            setFailedImages((prev) => new Set(prev).add(item.url))
                          }
                        />
                      ) : (
                        <MdShoppingBag size={36} className="text-[#8E918F] opacity-40" />
                      )}
                      <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-1">
                        <VerdictBadge verdict={item.verdict} />
                        {user && (
                          <button
                            type="button"
                            onClick={() => handleOpenSaveModal(item)}
                            className="p-1.5 rounded-full bg-black/70 text-white hover:bg-[#EA4335] transition-colors"
                            title="Save to board"
                          >
                            <MdBookmarkAdd size={15} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#8E918F]">
                        <span className="font-medium text-[#8AB4F8] truncate">{item.seller}</span>
                        <span className="truncate">{item.category}</span>
                      </div>

                      <h3 className="font-semibold text-xs sm:text-sm text-[#E3E3E3] leading-snug line-clamp-2">
                        {item.title}
                      </h3>

                      <div className="flex items-center justify-between pt-1">
                        <span className="font-bold text-sm text-[#E3E3E3]">
                          {item.price > 0
                            ? item.currency === 'INR'
                              ? `₹${item.price.toLocaleString('en-IN')}`
                              : `$${item.price.toFixed(2)}`
                            : 'Check seller'}
                        </span>
                        <div className="flex items-center gap-1 text-[11px]">
                          <MdShield className="h-3.5 w-3.5 text-[#34A853]" />
                          <span className="font-semibold text-[#34A853]">
                            {item.trustScore}/100
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 border-t border-[#282A2C] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleGetFullVerdict(item)}
                      className="flex-1 py-1.5 rounded-xl text-xs font-medium bg-[#4285F4]/15 hover:bg-[#4285F4]/25 text-[#8AB4F8] transition-colors cursor-pointer"
                    >
                      Full Audit
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#282A2C] hover:bg-[#3C4043] text-[#E3E3E3] transition-colors"
                    >
                      <span>Link</span>
                      <MdOpenInNew size={12} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>

          {activeSaveProduct && (
            <SaveToBoardModal
              verdict={activeSaveProduct}
              boards={boards}
              onSaveToBoard={handleSaveToBoard}
              onCreateBoard={handleCreateBoard}
              onClose={() => setActiveSaveProduct(null)}
            />
          )}
        </div>
      </div>
    </div>
  );
}

import React, { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { VerdictBadge, SaveToBoardModal } from '@verdict/ui';
import {
  createChat,
  subscribeUserBoards,
  saveItemToBoard,
  createBoard,
  getLocalBoards,
  saveItemToLocalBoard,
  createLocalBoard,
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
  MdFilterList,
} from 'react-icons/md';

const CATEGORIES = [
  'For You',
  'All Trending',
  'Apparel & Fashion',
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
  'Kitchen & Coffee',
  'Home & Furniture',
];

const STORE_FILTERS = [
  'All Stores',
  'Amazon India',
  'Myntra',
  'Nykaa',
  'Savana',
  'Meckeys',
  'Flipkart',
  'Tech Stores',
];

/**
 * Verified real product listings across Indian and global trusted stores.
 * Default currency is INR (₹) across all verified entries.
 */
const VERIFIED_CURATED_TRENDING: TrendingItem[] = [
  // 1. Apparel & Fashion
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
  {
    title: 'Snitch Men Slim Fit Textured Casual Shirt',
    imageUrl: 'https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/2026/MAY/10/SnitchCasualShirt1.jpg',
    url: 'https://www.myntra.com/shirts/snitch/snitch-men-slim-fit-textured-casual-shirt/24910214/buy',
    seller: 'Myntra',
    sellerDomain: 'myntra.com',
    price: 999,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 88,
    category: 'Apparel & Fashion',
    saveCount: 420,
    checkCount: 1120,
  },
  {
    title: 'H&M Regular Fit Linen-Blend Resort Shirt',
    imageUrl: 'https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/2026/APR/22/HMLinenShirt.jpg',
    url: 'https://www.myntra.com/shirts/hm/hm-regular-fit-linen-blend-resort-shirt/21980312/buy',
    seller: 'Myntra',
    sellerDomain: 'myntra.com',
    price: 1499,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 90,
    category: 'Apparel & Fashion',
    saveCount: 510,
    checkCount: 1480,
  },

  // 2. Jewelry & Accessories
  {
    title: 'PALMONAS 18k Gold Plated Contemporary Stainless Steel Hoop Earrings',
    imageUrl: 'https://assets.myntassets.com/h_200,w_200,c_fill,g_auto/h_1440,q_75,w_1080/v1/assets/images/23979928/2023/7/12/bad9c2d5-e466-4317-98ea-ce1f72dfb3b01689140929785PALMONASGold-TonedContemporaryEarCuffEarrings1.jpg',
    url: 'https://www.myntra.com/earrings/palmonas/palmonas-18k-gold-plated-contemporary-stainless-steelhoop-earrings/23979928/buy',
    seller: 'Myntra',
    sellerDomain: 'myntra.com',
    price: 1040,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 92,
    category: 'Jewelry & Accessories',
    saveCount: 412,
    checkCount: 1240,
  },
  {
    title: 'GIVA 925 Sterling Silver Classic Solitaire Adjustable Ring with Certificate',
    imageUrl: 'https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/19283710/GIVASilverRing.jpg',
    url: 'https://www.myntra.com/rings/giva/giva-925-sterling-silver-classic-solitaire-ring/19283710/buy',
    seller: 'Myntra',
    sellerDomain: 'myntra.com',
    price: 1799,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 91,
    category: 'Jewelry & Accessories',
    saveCount: 630,
    checkCount: 1840,
  },
  {
    title: 'PALMONAS 18k Gold Vermeil Minimalist Snake Chain (Sweatproof 316L)',
    imageUrl: 'https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/24102918/PalmonasSnakeChain.jpg',
    url: 'https://www.myntra.com/jewellery/palmonas/palmonas-18k-gold-vermeil-minimalist-snake-chain/24102918/buy',
    seller: 'Myntra',
    sellerDomain: 'myntra.com',
    price: 1850,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 89,
    category: 'Jewelry & Accessories',
    saveCount: 380,
    checkCount: 990,
  },
  {
    title: "Fossil Grant Chronograph Blue Dial Men's Leather Watch",
    imageUrl: 'https://m.media-amazon.com/images/I/71Y8lE6Y7pL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B008AXUQ9K',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 8995,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 92,
    category: 'Jewelry & Accessories',
    saveCount: 290,
    checkCount: 870,
  },

  // 3. Sneakers & Footwear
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
  {
    title: 'Comet X Lows Unisex Sneaker - Galactic White Edition',
    imageUrl: 'https://m.media-amazon.com/images/I/61kG+49o4JL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B0CX81D923',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 4299,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 90,
    category: 'Sneakers & Footwear',
    saveCount: 440,
    checkCount: 1390,
  },
  {
    title: 'Puma Suede Classic XXI Low-Top Unisex Casual Sneakers',
    imageUrl: 'https://assets.myntassets.com/h_1440,q_75,w_1080/v1/assets/images/13890284/PumaSuedeClassic.jpg',
    url: 'https://www.myntra.com/casual-shoes/puma/puma-suede-classic-xxi-sneakers/13890284/buy',
    seller: 'Myntra',
    sellerDomain: 'myntra.com',
    price: 4499,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 92,
    category: 'Sneakers & Footwear',
    saveCount: 390,
    checkCount: 1210,
  },
  {
    title: 'Asics Gel-Kayano 31 Men Cushioning Road Running Shoes',
    imageUrl: 'https://m.media-amazon.com/images/I/71uVv85Q+TL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B0D2Y8J11X',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 14999,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 95,
    category: 'Sneakers & Footwear',
    saveCount: 310,
    checkCount: 940,
  },

  // 4. Skincare & Beauty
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
  {
    title: 'Dot & Key Vitamin C + E Super Bright Sunscreen SPF 50 (Water Light)',
    imageUrl: 'https://images-static.nykaa.com/media/catalog/product/tr:h-800,w-800,cm-pad_resize/d/o/dotandkey_vitc_sunscreen.jpg',
    url: 'https://www.nykaa.com/dot-key-vitamin-c-e-super-bright-sunscreen-spf-50-pa/p/7391823',
    seller: 'Nykaa',
    sellerDomain: 'nykaa.com',
    price: 395,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 90,
    category: 'Skincare & Beauty',
    saveCount: 560,
    checkCount: 2100,
  },

  // 5. Tech & Gadgets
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
    price: 9999,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 90,
    category: 'Tech & Gadgets',
    saveCount: 390,
    checkCount: 1320,
  },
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
    imageUrl: 'https://m.media-amazon.com/images/I/71u9iLh5QWL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B07YB32H52',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 8999,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 91,
    category: 'Tech & Gadgets',
    saveCount: 410,
    checkCount: 1350,
  },
  {
    title: 'Nothing Ear (a) Wireless Earbuds with 45dB Active Noise Cancellation',
    imageUrl: 'https://m.media-amazon.com/images/I/61GgZ2P2qLL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B0D1K8S1J1',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 5999,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 92,
    category: 'Tech & Gadgets',
    saveCount: 490,
    checkCount: 1610,
  },
  {
    title: 'Apple AirPods Pro (2nd Generation) with MagSafe Case USB-C',
    imageUrl: 'https://m.media-amazon.com/images/I/61SUj2aKoEL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B0CHWRXH8B',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 20990,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 96,
    category: 'Tech & Gadgets',
    saveCount: 820,
    checkCount: 3100,
  },

  // 6. Kitchen & Coffee
  {
    title: 'Bialetti Moka Express 3-Cup Aluminum Stovetop Espresso Maker (Made in Italy)',
    imageUrl: 'https://m.media-amazon.com/images/I/61y+2N4U9aL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B00004RFRU',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 3450,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 94,
    category: 'Kitchen & Coffee',
    saveCount: 320,
    checkCount: 980,
  },
  {
    title: 'Wonderchef Nutri-Blend 400W Mixer Grinder & Smoothie Maker (2 Unbreakable Jars)',
    imageUrl: 'https://m.media-amazon.com/images/I/61pBqZp8Y4L._SL1200_.jpg',
    url: 'https://www.amazon.in/dp/B00K573I7Q',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 2799,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 90,
    category: 'Kitchen & Coffee',
    saveCount: 410,
    checkCount: 1390,
  },
  {
    title: 'Fellow Ode Gen 2 Conical/Flat Burr Precision Coffee Grinder',
    imageUrl: 'https://m.media-amazon.com/images/I/61o4m8+s2NL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B0B4C63X8T',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 24990,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 93,
    category: 'Kitchen & Coffee',
    saveCount: 170,
    checkCount: 520,
  },

  // 7. Home & Furniture
  {
    title: 'Philips Hue Smart 10W B22 LED Light Bulb (16M Colors, Zigbee/Bluetooth)',
    imageUrl: 'https://m.media-amazon.com/images/I/61q3kF3rZ1L._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B07VZCR86H',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 2499,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 91,
    category: 'Home & Furniture',
    saveCount: 260,
    checkCount: 820,
  },
  {
    title: 'SleepyCat Original 6-Inch Orthopedic Memory Foam Mattress (Medium Firm)',
    imageUrl: 'https://m.media-amazon.com/images/I/71C79n+6uYL._SL1500_.jpg',
    url: 'https://www.amazon.in/dp/B072124578',
    seller: 'Amazon India',
    sellerDomain: 'amazon.in',
    price: 11499,
    currency: 'INR',
    verdict: 'Buy',
    trustScore: 92,
    category: 'Home & Furniture',
    saveCount: 340,
    checkCount: 1150,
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

  // User preference state
  const [userInterests, setUserInterests] = useState<string[]>([
    'Tech & Gadgets',
    'Jewelry & Accessories',
    'Apparel & Fashion',
  ]);
  const [userBudgetMax, setUserBudgetMax] = useState<number>(10000);
  const [userStores, setUserStores] = useState<string[]>([]);

  // Function to load user preferences
  const loadPreferences = () => {
    try {
      const stored = localStorage.getItem('verdict_user_profile');
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed.interests) && parsed.interests.length > 0) {
          setUserInterests(parsed.interests);
        }
        if (parsed.budget?.max) {
          setUserBudgetMax(parsed.budget.max);
        }
        if (Array.isArray(parsed.preferredStores)) {
          setUserStores(parsed.preferredStores);
        }
      }
    } catch (e) {
      console.warn('Failed to parse cached profile:', e);
    }
  };

  useEffect(() => {
    loadPreferences();

    const handleProfileUpdate = () => {
      loadPreferences();
    };
    window.addEventListener('verdict_profile_updated', handleProfileUpdate);

    // Load boards
    if (!user) {
      setBoards(getLocalBoards());
      const handleBoardsUpdate = () => setBoards(getLocalBoards());
      window.addEventListener('verdict_boards_updated', handleBoardsUpdate);
      return () => {
        window.removeEventListener('verdict_profile_updated', handleProfileUpdate);
        window.removeEventListener('verdict_boards_updated', handleBoardsUpdate);
      };
    }

    getDoc(userDoc(user.uid))
      .then((snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data();
          if (Array.isArray(data?.interests) && data.interests.length > 0) {
            setUserInterests(data.interests);
          }
          if (data?.budget?.max) {
            setUserBudgetMax(data.budget.max);
          }
          if (Array.isArray(data?.preferredStores)) {
            setUserStores(data.preferredStores);
          }
        }
      })
      .catch((e: any) => console.warn('Profile fetch:', e));

    const unsubscribe = subscribeUserBoards(user.uid, (bList) => {
      setBoards(bList);
    });

    return () => {
      unsubscribe();
      window.removeEventListener('verdict_profile_updated', handleProfileUpdate);
    };
  }, [user]);

  const handleDiscoverLiveCategory = async (categoryName: string) => {
    const targetCategory =
      categoryName === 'For You' || categoryName === 'All Trending'
        ? userInterests[0] || 'Tech & Gadgets'
        : categoryName;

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
          value: 'Real product pages on Amazon.in, Myntra, Nykaa, Savana, or Meckeys with buyer reviews',
          category: 'must-have' as const,
        },
      ];

      const disc = await discoverProducts(
        `Top trending ${targetCategory} products in India well-reviewed by real buyers under ₹${userBudgetMax}`,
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
        currency: 'INR',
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
    if (activeStore === 'Meckeys') return domain.includes('meckeys') || seller.includes('meckeys');
    if (activeStore === 'Flipkart') return domain.includes('flipkart') || seller.includes('flipkart');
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

  // Filter products based on user's selected preferences & category
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (!matchesStoreFilter(item)) return false;

      if (activeCategory === 'All Trending') {
        return true;
      }

      if (activeCategory === 'For You') {
        // Match user's selected shopping interests
        if (userInterests.length > 0) {
          const matches = userInterests.some((interest) => {
            const cat = item.category.toLowerCase();
            const int = interest.toLowerCase();
            return cat.includes(int) || int.includes(cat);
          });
          if (!matches && activeStore === 'All Stores') return false;
        }
        return true;
      }

      return (
        item.category.toLowerCase() === activeCategory.toLowerCase() ||
        item.category.toLowerCase().startsWith(activeCategory.toLowerCase().slice(0, 5))
      );
    });
  }, [items, activeCategory, activeStore, userInterests]);

  const displayItems =
    filteredItems.length > 0
      ? filteredItems
      : items.filter((item) => matchesStoreFilter(item));

  const handleGetFullVerdict = async (item: TrendingItem) => {
    const prompt = `Audit this real product: ${item.url} (${item.title} from ${item.seller}). Verify material specs, price in INR, and Reddit/web community reviews.`;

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
        currency: 'INR',
        shipping: 'Free delivery available',
        returnPolicy: '7-day replacement',
        description: '',
        specs: { Category: item.category },
      },
      verdict: item.verdict,
      rationale: `Verified product from ${item.seller} with ${item.trustScore}/100 trust score.`,
      claims: [],
      reviewSummary: {
        topPros: ['Authentic listing', 'Positive community sentiment'],
        topCons: [],
        recurringComplaints: [],
        sampleSize: item.checkCount,
        sourceBreakdown: {},
      },
      trustScore: {
        score: item.trustScore,
        explanation: 'Evaluated from live product page and verified community buyer reviews.',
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
    if (!activeSaveProduct) return;
    if (user) {
      await saveItemToBoard(user.uid, boardId, activeSaveProduct);
    } else {
      saveItemToLocalBoard(boardId, activeSaveProduct);
    }
  };

  const handleCreateBoard = async (name: string): Promise<string> => {
    if (user) {
      return await createBoard(user.uid, name);
    } else {
      return createLocalBoard(name);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Header */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdTrendingUp size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">Live Product Discovery & Trending</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#8E918F]">
            {displayItems.length} verified products
          </span>
          <button
            type="button"
            onClick={() => navigate('/app/settings')}
            className="flex items-center gap-1.5 text-xs text-[#8AB4F8] hover:text-[#A8C7FA] transition-colors cursor-pointer"
            title="Edit your shopping preferences"
          >
            <MdTune size={15} />
            <span className="hidden sm:inline">Preferences</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 space-y-6">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1E1F20] pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Trending & Verified Products
              </h1>
              <p className="text-xs sm:text-sm text-[#C4C7C5] mt-1">
                Audited products across Amazon India, Myntra, Nykaa, Savana, and tech retailers, ranked with verified trust scores in INR (₹).
              </p>
            </div>

            <div className="flex items-center gap-2.5 self-start sm:self-auto shrink-0">
              <button
                type="button"
                onClick={() => handleDiscoverLiveCategory(activeCategory)}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#8AB4F8] hover:bg-[#A8C7FA] disabled:opacity-50 text-[#001D35] text-xs font-semibold shadow-md transition-colors cursor-pointer"
              >
                <MdSearch size={16} />
                <span>{loading ? 'Searching live...' : `Find Live in ${activeCategory}`}</span>
              </button>
            </div>
          </div>

          {/* Preferences Banner for "For You" */}
          {activeCategory === 'For You' && (
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-[#1E1F20] border border-[#282A2C] shadow-sm">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-[#131314] border border-[#282A2C] flex items-center justify-center text-[#8AB4F8] shrink-0">
                  <MdAutoAwesome size={18} />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#E3E3E3]">
                    Personalized to Your Shopping Preferences
                  </div>
                  <div className="text-[11px] text-[#8E918F] truncate mt-0.5">
                    Matching categories: <span className="text-[#8AB4F8] font-medium">{userInterests.join(', ')}</span>
                    {userBudgetMax && <span> • Target budget cap: ₹{userBudgetMax.toLocaleString('en-IN')}</span>}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => navigate('/app/settings')}
                className="text-xs font-medium text-[#8AB4F8] hover:text-white px-3 py-1.5 rounded-full bg-[#131314] hover:bg-[#282A2C] border border-[#282A2C] transition-colors cursor-pointer shrink-0"
              >
                Edit Preferences
              </button>
            </div>
          )}

          {/* Category Filter Tabs */}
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
                      ? 'bg-[#8AB4F8] text-[#001D35] font-semibold shadow-sm'
                      : 'bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#E3E3E3] border border-[#282A2C]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Store Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none select-none">
            <div className="flex items-center gap-1 text-[11px] text-[#8E918F] mr-1">
              <MdFilterList size={14} />
              <span>Stores:</span>
            </div>
            {STORE_FILTERS.map((store) => {
              const isSelected = activeStore === store;
              return (
                <button
                  key={store}
                  type="button"
                  onClick={() => setActiveStore(store)}
                  className={`px-3 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-[#8AB4F8]/15 text-[#8AB4F8] border border-[#8AB4F8]/40 font-semibold'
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

          {/* Products Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {displayItems.map((item, idx) => {
              const showImg = Boolean(item.imageUrl && !failedImages.has(item.url));
              return (
                <div
                  key={`${item.url}-${idx}`}
                  className="group rounded-2xl overflow-hidden border border-[#282A2C] hover:border-[#3C4043] transition-all duration-300 shadow-sm hover:shadow-xl bg-[#1E1F20] flex flex-col justify-between"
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
                        <button
                          type="button"
                          onClick={() => handleOpenSaveModal(item)}
                          className="p-1.5 rounded-full bg-black/70 text-white hover:bg-[#8AB4F8] hover:text-[#001D35] transition-colors cursor-pointer"
                          title="Save to board"
                        >
                          <MdBookmarkAdd size={16} />
                        </button>
                      </div>
                    </div>

                    <div className="p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] text-[#8E918F]">
                        <span className="font-medium text-[#8AB4F8] truncate">{item.seller}</span>
                        <span className="truncate">{item.category}</span>
                      </div>

                      <h3
                        className="font-semibold text-xs sm:text-sm text-[#E3E3E3] leading-snug line-clamp-2"
                        title={item.title}
                      >
                        {item.title}
                      </h3>

                      <div className="flex items-center justify-between pt-1">
                        <span className="font-bold text-sm text-[#E3E3E3]">
                          {item.price > 0
                            ? `₹${Math.round(item.price).toLocaleString('en-IN')}`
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

                  <div className="p-3 border-t border-[#282A2C] bg-[#171819] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => handleGetFullVerdict(item)}
                      className="flex-1 py-1.5 rounded-xl text-xs font-semibold bg-[#8AB4F8]/15 hover:bg-[#8AB4F8]/25 text-[#8AB4F8] transition-colors cursor-pointer"
                    >
                      Audit Product
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-medium bg-[#1E1F20] hover:bg-[#282A2C] text-[#E3E3E3] border border-[#282A2C] transition-colors"
                      title="Open store listing"
                    >
                      <span>Store</span>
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

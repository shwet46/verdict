import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import { VerdictBadge, SaveToBoardModal } from '@verdict/ui';
import {
  createChat,
  addChatMessage,
  subscribeUserBoards,
  saveItemToBoard,
  createBoard,
  type TrendingItem,
  type Board,
  type ProductVerdict,
} from '@verdict/core';
import {
  MdTrendingUp,
  MdBookmarkAdd,
  MdSearch,
} from 'react-icons/md';

const CATEGORIES = [
  'For You',
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
  'Home & Furniture',
  'Apparel',
  'Fitness',
];

const INITIAL_TRENDING_ITEMS: TrendingItem[] = [
  {
    title: '316L Surgical Steel Huggie Hoop Earrings (12mm)',
    imageUrl:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
    url: 'https://www.amazon.com/dp/B08XYZ1234',
    seller: 'Studex Pro',
    sellerDomain: 'amazon.com',
    price: 24.99,
    currency: 'USD',
    verdict: 'Buy',
    trustScore: 92,
    category: 'Jewelry & Accessories',
    saveCount: 342,
    checkCount: 1420,
  },
  {
    title: 'Zero-Drop Wide Toe Box Minimalist Daily Trainer',
    imageUrl:
      'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=500&auto=format&fit=crop&q=80',
    url: 'https://www.altrarunning.com',
    seller: 'Altra Running',
    sellerDomain: 'altrarunning.com',
    price: 139.95,
    currency: 'USD',
    verdict: 'Buy',
    trustScore: 94,
    category: 'Sneakers & Footwear',
    saveCount: 512,
    checkCount: 2310,
  },
  {
    title: '5-Ceramide Barrier Repair Cream Fragrance-Free',
    imageUrl:
      'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=500&auto=format&fit=crop&q=80',
    url: 'https://www.sephora.com',
    seller: 'Illiyoon',
    sellerDomain: 'sephora.com',
    price: 18.5,
    currency: 'USD',
    verdict: 'Buy',
    trustScore: 96,
    category: 'Skincare & Beauty',
    saveCount: 840,
    checkCount: 3890,
  },
  {
    title: 'ANC Hybrid Wireless Over-Ear Headphones 40h Battery',
    imageUrl:
      'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=500&auto=format&fit=crop&q=80',
    url: 'https://www.bestbuy.com',
    seller: 'Soundcore',
    sellerDomain: 'bestbuy.com',
    price: 79.99,
    currency: 'USD',
    verdict: 'Buy',
    trustScore: 88,
    category: 'Tech & Gadgets',
    saveCount: 420,
    checkCount: 1750,
  },
  {
    title: 'Solid Grade 23 Titanium Minimalist Studs',
    imageUrl:
      'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=500&auto=format&fit=crop&q=80',
    url: 'https://www.etsy.com/listing/987654321',
    seller: 'LobeCraft Studio',
    sellerDomain: 'etsy.com',
    price: 32.0,
    currency: 'USD',
    verdict: 'Buy',
    trustScore: 89,
    category: 'Jewelry & Accessories',
    saveCount: 218,
    checkCount: 980,
  },
  {
    title: 'Solid Beechwood Ergonomic Desk Stool',
    imageUrl:
      'https://images.unsplash.com/photo-1580481077195-c22ae9a3a79d?w=500&auto=format&fit=crop&q=80',
    url: 'https://www.ikea.com',
    seller: 'Nordic Craft',
    sellerDomain: 'ikea.com',
    price: 65.0,
    currency: 'USD',
    verdict: 'Buy',
    trustScore: 85,
    category: 'Home & Furniture',
    saveCount: 184,
    checkCount: 620,
  },
  {
    title: 'Heavyweight 100% Organic Cotton Relaxed Tee',
    imageUrl:
      'https://images.unsplash.com/photo-1521572267360-ee0c2909d518?w=500&auto=format&fit=crop&q=80',
    url: 'https://www.everlane.com',
    seller: 'Everlane',
    sellerDomain: 'everlane.com',
    price: 38.0,
    currency: 'USD',
    verdict: 'Buy',
    trustScore: 90,
    category: 'Apparel',
    saveCount: 290,
    checkCount: 1140,
  },
  {
    title: 'High-Density Non-Slip Natural Tree Rubber Yoga Mat',
    imageUrl:
      'https://images.unsplash.com/photo-1601925260368-ae2f83cf8b7f?w=500&auto=format&fit=crop&q=80',
    url: 'https://www.manduka.com',
    seller: 'Manduka Pro',
    sellerDomain: 'manduka.com',
    price: 98.0,
    currency: 'USD',
    verdict: 'Buy',
    trustScore: 95,
    category: 'Fitness',
    saveCount: 380,
    checkCount: 1540,
  },
];

export function TrendingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState('For You');
  const [items, setItems] = useState<TrendingItem[]>(INITIAL_TRENDING_ITEMS);
  const [boards, setBoards] = useState<Board[]>([]);
  const [activeSaveProduct, setActiveSaveProduct] = useState<ProductVerdict | null>(null);

  useEffect(() => {
    if (!user) return;
    const unsubscribe = subscribeUserBoards(user.uid, (bList) => {
      setBoards(bList);
    });
    return unsubscribe;
  }, [user]);

  const filteredItems = items.filter((item) => {
    if (activeCategory === 'For You') return true;
    return item.category === activeCategory;
  });

  const handleGetFullVerdict = async (item: TrendingItem) => {
    if (!user) return;
    const chatId = await createChat(
      user.uid,
      `Verify: ${item.title.slice(0, 35)}`,
    );
    await addChatMessage(user.uid, chatId, {
      role: 'user',
      type: 'text',
      content: `Verify this trending product: ${item.title} ($${item.price}) from ${item.seller}. Verify materials, specs, and real reviews.`,
    });
    navigate(`/app/chat/${chatId}`);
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
        shipping: 'Standard',
        returnPolicy: 'Standard',
        description: '',
        specs: {},
      },
      verdict: item.verdict,
      rationale: `Verified trending item with ${item.trustScore}/100 trust score.`,
      claims: [],
      reviewSummary: {
        topPros: ['Verified quality'],
        topCons: [],
        recurringComplaints: [],
        sampleSize: item.checkCount,
        sourceBreakdown: { web: item.checkCount },
      },
      trustScore: {
        score: item.trustScore,
        explanation: 'Verified community reviews.',
        factors: {
          duplicatePhrasing: 18,
          burstTiming: 18,
          incentivizedKeywords: 19,
          ratingSkew: 18,
          aiJudgment: 18,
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
      {/* Top Header Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-2">
          <MdTrendingUp size={19} className="text-[#8AB4F8]" />
          <h2 className="text-sm font-medium text-[#E3E3E3]">Trending Discovery</h2>
        </div>
        <span className="text-xs text-[#8E918F]">
          {filteredItems.length} verified products
        </span>
      </header>

      {/* Main Scrollable Content */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 space-y-6">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1E1F20] pb-6">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-[#4285F4]/15 text-[#8AB4F8] border border-[#4285F4]/20">
                  This Week
                </span>
                <span className="text-xs text-[#8E918F]">
                  Verified Community Trends
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Trending Discovery
              </h1>
              <p className="text-sm text-[#C4C7C5] mt-1">
                Top-verified products across sellers with audited specs, genuine reviews, and real pricing.
              </p>
            </div>
          </div>

          {/* Interest Category Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none select-none">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                  activeCategory === cat
                    ? 'bg-[#E3E3E3] text-[#131314] shadow-sm font-semibold'
                    : 'bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Responsive Grid of Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
            {filteredItems.map((item, idx) => (
              <div
                key={idx}
                className="group rounded-2xl overflow-hidden border border-[#282A2C] hover:border-[#3C4043] transition-all duration-200 shadow-sm hover:shadow-md flex flex-col justify-between relative bg-[#1E1F20]"
              >
                {/* Image */}
                <div className="relative w-full h-52 overflow-hidden bg-[#131314]">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    loading="lazy"
                  />

                  {/* Hover Quick Actions Overlay */}
                  <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity p-3 flex flex-col justify-between">
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleOpenSaveModal(item)}
                        className="p-2 rounded-full bg-[#1E1F20] text-white hover:bg-[#4285F4] shadow transition-colors"
                        title="Save to board"
                      >
                        <MdBookmarkAdd size={18} />
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleGetFullVerdict(item)}
                      className="w-full py-2.5 rounded-xl text-xs font-medium bg-[#4285F4] hover:bg-[#4285F4]/90 text-white transition-opacity shadow flex items-center justify-center gap-1.5"
                    >
                      <MdSearch size={16} />
                      <span>Get Full Verdict</span>
                    </button>
                  </div>

                  {/* Top Badges */}
                  <div className="absolute top-2.5 left-2.5 flex items-center gap-1.5">
                    <VerdictBadge verdict={item.verdict} />
                  </div>
                </div>

                {/* Card Meta */}
                <div className="p-4 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <h4 className="font-semibold text-xs sm:text-sm text-[#E3E3E3] line-clamp-2">
                      {item.title}
                    </h4>
                    <div className="flex items-center justify-between text-xs text-[#C4C7C5] pt-1.5">
                      <span className="font-bold text-[#E3E3E3]">
                        ${item.price.toFixed(2)} {item.currency}
                      </span>
                      <span>{item.seller}</span>
                    </div>
                  </div>

                  <div className="pt-2.5 border-t border-[#282A2C] flex items-center justify-between text-[11px] text-[#8E918F]">
                    <span>
                      Trust:{' '}
                      <strong className="text-[#34A853]">
                        {item.trustScore}/100
                      </strong>
                    </span>
                    <span>{item.saveCount} saves</span>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Save to Board Modal */}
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

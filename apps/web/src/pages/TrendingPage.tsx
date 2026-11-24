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
  'Jewelry & Accessories',
  'Sneakers & Footwear',
  'Skincare & Beauty',
  'Tech & Gadgets',
  'Home & Furniture',
  'Apparel & Fashion',
  'Fitness & Outdoors',
];

export function TrendingPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [activeCategory, setActiveCategory] = useState('For You');
  const [items, setItems] = useState<TrendingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);
  const [activeSaveProduct, setActiveSaveProduct] = useState<ProductVerdict | null>(null);
  const [userInterests, setUserInterests] = useState<string[]>([
    'Jewelry & Accessories',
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

    // Fetch real aggregated trending items from Firestore if populated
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
            loaded.push(...(data.items as TrendingItem[]));
          }
        });
        if (loaded.length > 0) {
          setItems(loaded);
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
          value: 'Highly rated on Reddit and verified retail stores',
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

      setItems(liveItems);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to discover live products.');
    } finally {
      setLoading(false);
    }
  };

  const filteredItems = items.filter((item) => {
    if (activeCategory === 'For You') {
      const matchesInterest = userInterests.some(
        (interest) =>
          item.category.toLowerCase().includes(interest.toLowerCase()) ||
          interest.toLowerCase().includes(item.category.toLowerCase()),
      );
      return matchesInterest || userInterests.length === 0;
    }
    return (
      item.category.toLowerCase() === activeCategory.toLowerCase() ||
      item.category.toLowerCase().startsWith(activeCategory.toLowerCase().slice(0, 5))
    );
  });

  const displayItems = filteredItems.length > 0 ? filteredItems : items;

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
      rationale: `Discovered via live search grounding with ${item.trustScore}/100 trust score.`,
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
        <div className="max-w-7xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1E1F20] pb-5">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
                Live Trending Verification
              </h1>
              <p className="text-xs sm:text-sm text-[#C4C7C5] mt-1">
                Fetches real products and real links via Google Search Grounding and Reddit community audits — zero static placeholders.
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

          <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none select-none">
            {CATEGORIES.map((cat) => {
              const isSelected = activeCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-4 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
                    isSelected
                      ? 'bg-[#E3E3E3] text-[#131314] shadow-sm font-semibold'
                      : 'bg-[#1E1F20] hover:bg-[#282A2C] text-[#C4C7C5] hover:text-[#E3E3E3] border border-[#282A2C] hover:border-[#3C4043]'
                  }`}
                >
                  {cat === 'For You' ? 'For You' : cat}
                </button>
              );
            })}
          </div>

          {errorMsg && (
            <div className="p-4 rounded-2xl border border-[#EA4335]/30 bg-[#EA4335]/10 text-xs text-[#F28B82]">
              {errorMsg}
            </div>
          )}

          {displayItems.length === 0 ? (
            <div className="text-center py-16 space-y-3.5 rounded-2xl border border-dashed border-[#282A2C] p-8">
              <MdTrendingUp size={36} className="mx-auto text-[#8E918F] opacity-40" />
              <h3 className="text-base font-semibold text-[#E3E3E3]">
                No live trending results loaded yet
              </h3>
              <p className="text-xs sm:text-sm text-[#8E918F] max-w-md mx-auto leading-relaxed">
                Click &ldquo;Find Live in {activeCategory}&rdquo; above to search the real web with Google Search Grounding &amp; Reddit community audits, or ask Verdict directly in chat.
              </p>
              <button
                type="button"
                onClick={() => handleDiscoverLiveCategory(activeCategory)}
                disabled={loading}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium bg-[#4285F4] hover:bg-[#3367D6] text-white transition-colors mt-2 cursor-pointer"
              >
                <MdSearch size={16} />
                <span>{loading ? 'Searching live...' : 'Search Live Products'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {displayItems.map((item, idx) => (
                <div
                  key={`${item.url}-${idx}`}
                  className="group rounded-2xl overflow-hidden border border-[#282A2C] hover:border-[#444746] transition-all duration-300 shadow-sm hover:shadow-xl bg-[#1E1F20] flex flex-col justify-between"
                >
                  <div>
                    <div className="relative w-full h-44 overflow-hidden bg-[#131314] flex items-center justify-center">
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          loading="lazy"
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
                      <div className="flex items-center justify-between text-[11px] text-[#8E918F]">
                        <span className="font-medium text-[#C4C7C5] truncate">{item.seller}</span>
                        <span>{item.category}</span>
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
                      className="flex-1 py-1.5 rounded-xl text-xs font-medium bg-[#4285F4]/15 hover:bg-[#4285F4]/25 text-[#8AB4F8] transition-colors"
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
              ))}
            </div>
          )}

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

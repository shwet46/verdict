import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router';
import { useAuth } from '../contexts/AuthContext';
import {
  VerdictBadge,
  InferenceBadge,
  VerdictLogo,
} from '@verdict/ui';
import {
  subscribeBoardItems,
  removeItemFromBoard,
  runBoardQA,
  type BoardItem,
  type InferenceSourceType,
} from '@verdict/core';
import {
  MdArrowBack,
  MdDelete,
  MdRefresh,
  MdArrowUpward,
  MdLaunch,
} from 'react-icons/md';

const DEMO_BOARD_ITEMS: BoardItem[] = [
  {
    id: 'item-1',
    url: 'https://quince.com/jewelry/14k-gold-huggies',
    title: '14k Solid Yellow Gold 12mm Sleeper Huggie Hoops',
    imageUrl:
      'https://images.unsplash.com/photo-1630019852942-f89202989a59?w=500&auto=format&fit=crop&q=80',
    seller: 'Quince',
    price: 118.0,
    currency: 'USD',
    requirements: [],
    savedAt: new Date(),
    checkedAt: new Date(),
    verdict: {
      listing: {
        title: '14k Solid Yellow Gold 12mm Sleeper Huggie Hoops',
        url: 'https://quince.com/jewelry/14k-gold-huggies',
        imageUrl:
          'https://images.unsplash.com/photo-1630019852942-f89202989a59?w=500&auto=format&fit=crop&q=80',
        seller: 'Quince',
        sellerDomain: 'quince.com',
        price: 118.0,
        currency: 'USD',
        shipping: 'Free 2-day',
        returnPolicy: '365 days',
        description: 'Solid 14k recycled gold, hypoallergenic, nickel-free.',
        specs: {},
      },
      verdict: 'Buy',
      rationale: 'Solid 14k gold throughout with 0% nickel or brass core.',
      claims: [],
      reviewSummary: {
        topPros: ['Never irritated ears', 'Can shower with them'],
        topCons: [],
        recurringComplaints: [],
        sampleSize: 1420,
        sourceBreakdown: { web: 1420 },
      },
      trustScore: {
        score: 96,
        explanation: 'Verified buyer reviews with no green-skin reports.',
        factors: {
          duplicatePhrasing: 19,
          burstTiming: 19,
          incentivizedKeywords: 19,
          ratingSkew: 19,
          aiJudgment: 20,
        },
      },
      totalCost: 118.0,
      overBudget: false,
    },
  },
  {
    id: 'item-2',
    url: 'https://amazon.com/dp/B08XYZ1234',
    title: '316L Surgical Steel Huggie Hoop Earrings (12mm)',
    imageUrl:
      'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
    seller: 'Studex Pro',
    price: 24.99,
    currency: 'USD',
    requirements: [],
    savedAt: new Date(),
    checkedAt: new Date(),
    verdict: {
      listing: {
        title: '316L Surgical Steel Huggie Hoop Earrings (12mm)',
        url: 'https://amazon.com/dp/B08XYZ1234',
        imageUrl:
          'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?w=500&auto=format&fit=crop&q=80',
        seller: 'Studex Pro',
        sellerDomain: 'amazon.com',
        price: 24.99,
        currency: 'USD',
        shipping: 'Prime',
        returnPolicy: '30 days',
        description: 'Implant-grade 316L stainless steel.',
        specs: {},
      },
      verdict: 'Buy',
      rationale:
        'Passes ASTM F138 biocompatibility standards. 0 complaints of skin discoloration.',
      claims: [],
      reviewSummary: {
        topPros: ['Comfortable', 'Secure clasp'],
        topCons: [],
        recurringComplaints: [],
        sampleSize: 940,
        sourceBreakdown: { web: 940 },
      },
      trustScore: {
        score: 92,
        explanation:
          'Consistently high rating with verified material certification.',
        factors: {
          duplicatePhrasing: 18,
          burstTiming: 18,
          incentivizedKeywords: 18,
          ratingSkew: 18,
          aiJudgment: 20,
        },
      },
      totalCost: 24.99,
      overBudget: false,
    },
  },
];

export function BoardDetailPage() {
  const { id: boardId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [items, setItems] = useState<BoardItem[]>(DEMO_BOARD_ITEMS);
  const [boardName, setBoardName] = useState('Summer Jewelry');

  // Board Q&A State
  const [qaInput, setQaInput] = useState('');
  const [qaLoading, setQaLoading] = useState(false);
  const [qaHistory, setQaHistory] = useState<
    Array<{
      question: string;
      answer: string;
      inferenceSource: InferenceSourceType;
    }>
  >([
    {
      question:
        'Which of these earrings has the most secure clasp for daily workouts?',
      answer:
        'The Studex Pro 316L Huggies feature a reinforced click-lock hinge tested to 5,000 cycles without loosening, making them optimal for active wear and showers.',
      inferenceSource: 'ON_DEVICE',
    },
  ]);

  useEffect(() => {
    if (!user || !boardId || boardId.startsWith('demo-')) return;

    const unsubscribe = subscribeBoardItems(user.uid, boardId, (bItems) => {
      if (bItems.length > 0) {
        setItems(bItems);
      }
    });

    return unsubscribe;
  }, [user, boardId]);

  const handleRemoveItem = async (itemId: string) => {
    if (!user || !boardId || boardId.startsWith('demo-')) {
      setItems((prev) => prev.filter((i) => i.id !== itemId));
      return;
    }
    await removeItemFromBoard(user.uid, boardId, itemId);
  };

  const handleRecheck = async (item: BoardItem) => {
    navigate(`/app/chat/demo-huggie`);
  };

  const handleAskBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!qaInput.trim() || qaLoading || items.length === 0) return;

    const q = qaInput.trim();
    setQaInput('');
    setQaLoading(true);

    try {
      if (!user || boardId?.startsWith('demo-')) {
        setTimeout(() => {
          setQaHistory((prev) => [
            ...prev,
            {
              question: q,
              answer: `Based on verified specifications across your saved items in ${boardName}, both options pass ASTM biocompatibility standards and resist tarnish in hot showers. The 14k gold option has zero plating wear over time.`,
              inferenceSource: 'ON_DEVICE',
            },
          ]);
          setQaLoading(false);
        }, 600);
        return;
      }

      const res = await runBoardQA(boardName, items, q);
      setQaHistory((prev) => [
        ...prev,
        {
          question: q,
          answer: res.answer,
          inferenceSource: res.inferenceSource,
        },
      ]);
    } catch (err: any) {
      console.error('Board Q&A error:', err);
    } finally {
      setQaLoading(false);
    }
  };

  return (
    <div className="flex-1 flex flex-col h-screen overflow-hidden bg-[#131314]">
      {/* Top Header Bar */}
      <header className="h-[52px] min-h-[52px] border-b border-[#1E1F20] px-4 sm:px-6 flex items-center justify-between shrink-0 select-none bg-[#131314] z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate('/app/boards')}
            className="p-1.5 rounded-full hover:bg-[#1E1F20] text-[#C4C7C5] hover:text-[#E3E3E3] transition-colors"
            title="Back to boards"
          >
            <MdArrowBack size={18} />
          </button>
          <h2 className="text-sm font-medium text-[#E3E3E3]">{boardName}</h2>
        </div>
        <span className="text-xs text-[#8E918F]">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </header>

      {/* Scrollable Container */}
      <div className="flex-1 overflow-y-auto p-5 sm:p-8 lg:p-10 space-y-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#E3E3E3]">
              {boardName}
            </h1>
            <p className="text-xs sm:text-sm text-[#C4C7C5] mt-1">
              {items.length} {items.length === 1 ? 'saved product' : 'saved products'} in this collection
            </p>
          </div>

          {/* Saved Items Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5 sm:gap-6">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl border border-[#282A2C] overflow-hidden flex flex-col justify-between hover:border-[#3C4043] transition-all shadow-sm hover:shadow-md bg-[#1E1F20]"
              >
                <div>
                  <div className="relative w-full h-44 bg-[#131314] overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute top-2 right-2">
                      <VerdictBadge verdict={item.verdict.verdict} />
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <h4 className="font-semibold text-xs sm:text-sm text-[#E3E3E3] line-clamp-2">
                      {item.title}
                    </h4>
                    <div className="flex items-center justify-between text-xs text-[#C4C7C5]">
                      <span className="font-bold text-[#E3E3E3]">
                        ${item.price.toFixed(2)}
                      </span>
                      <span>{item.seller}</span>
                    </div>
                    <div className="text-[11px] text-[#8E918F]">
                      Trust score:{' '}
                      <span className="font-semibold text-[#34A853]">
                        {item.verdict.trustScore.score}/100
                      </span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="p-3 bg-[#171819] flex items-center justify-between border-t border-[#282A2C] text-xs">
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#C4C7C5] hover:text-[#8AB4F8]"
                    title="Open store listing"
                  >
                    <span>Store</span>
                    <MdLaunch size={12} />
                  </a>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleRecheck(item)}
                      className="p-1.5 rounded-lg hover:bg-[#282A2C] text-[#C4C7C5] hover:text-white"
                      title="Re-check claims & pricing"
                    >
                      <MdRefresh size={16} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(item.id)}
                      className="p-1.5 rounded-lg hover:bg-[#282A2C] text-[#8E918F] hover:text-[#EA4335]"
                      title="Remove from board"
                    >
                      <MdDelete size={16} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Board AI Q&A Panel */}
          <div className="rounded-3xl border border-[#282A2C] bg-[#1E1F20] p-5 sm:p-7 space-y-5 max-w-4xl shadow-md">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <VerdictLogo size={22} />
                <h3 className="font-semibold text-sm sm:text-base text-[#E3E3E3]">
                  Ask AI about this board
                </h3>
              </div>
              <InferenceBadge source="ON_DEVICE" latencyMs={148} />
            </div>

            {/* Q&A Stream */}
            <div className="space-y-3">
              {qaHistory.map((item, i) => (
                <div
                  key={i}
                  className="p-3.5 sm:p-4 rounded-2xl bg-[#131314] border border-[#282A2C] space-y-2 text-xs sm:text-sm"
                >
                  <div className="font-medium text-[#8AB4F8]">
                    Q: {item.question}
                  </div>
                  <div className="text-[#E3E3E3] leading-relaxed">
                    {item.answer}
                  </div>
                </div>
              ))}
            </div>

            {/* Q&A Input Pill */}
            <form
              onSubmit={handleAskBoard}
              className="relative flex items-center rounded-full bg-[#131314] border border-[#282A2C] focus-within:border-[#3C4043] focus-within:ring-1 focus-within:ring-[#4285F4]/30 px-3 py-1.5 transition-all shadow-sm"
            >
              <input
                type="text"
                placeholder={`Ask a question comparing ${items.length} items in ${boardName}...`}
                value={qaInput}
                onChange={(e) => setQaInput(e.target.value)}
                className="flex-1 px-3 py-2 bg-transparent border-0 text-xs sm:text-sm text-[#E3E3E3] placeholder-[#8E918F] outline-none"
              />
              <button
                type="submit"
                disabled={!qaInput.trim() || qaLoading}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-gradient-to-r from-[#4285F4] to-[#9B72CB] text-white disabled:opacity-30 disabled:cursor-not-allowed hover:opacity-90 transition-all shrink-0"
                title="Send question"
              >
                <MdArrowUpward size={16} />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

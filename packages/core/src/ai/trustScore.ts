import type { TrustScore } from '../types';

export interface RawReview {
  id: string;
  text: string;
  rating: number; // 1 to 5
  date: string | Date;
  verifiedPurchase?: boolean;
  author?: string;
  source?: string;
}

export interface HeuristicBreakdown {
  duplicatePhrasingScore: number; // 0 (bad) to 20 (good)
  burstTimingScore: number;        // 0 (bad) to 20 (good)
  incentivizedScore: number;       // 0 (bad) to 20 (good)
  ratingSkewScore: number;         // 0 (bad) to 20 (good)
  totalDeterministicScore: number; // 0 to 80 (remaining 20 for AI judgment)
  flaggedPhrases: string[];
  flaggedKeywords: string[];
  burstPeriods: string[];
}

const INCENTIVIZED_KEYWORDS = [
  'free product',
  'sponsored',
  'promotion',
  'in exchange for',
  'honest review',
  'gifted',
  'provided complimentary',
  'received free',
  'paid partnership',
  'brand ambassador',
  'sample provided',
];

/**
 * Deterministic Trust Score Heuristics
 * Analyzes review authenticity using 4 key signals:
 * 1. Duplicate phrasing across different reviews
 * 2. Burst timing (unusual spike of reviews in short window)
 * 3. Incentivized / sponsored review keywords
 * 4. Extreme rating skew (unnatural 5-star clustering without detail)
 */
export function analyzeReviewHeuristics(reviews: RawReview[]): HeuristicBreakdown {
  if (!reviews || reviews.length === 0) {
    return {
      duplicatePhrasingScore: 15,
      burstTimingScore: 15,
      incentivizedScore: 20,
      ratingSkewScore: 15,
      totalDeterministicScore: 65,
      flaggedPhrases: [],
      flaggedKeywords: [],
      burstPeriods: [],
    };
  }

  // 1. Duplicate phrasing detection (shingle/n-gram or sentence matching)
  const phrases = new Map<string, number>();
  const flaggedPhrases: string[] = [];

  for (const review of reviews) {
    const sentences = review.text
      .toLowerCase()
      .split(/[.!?]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 25); // Ignore very short sentences like "Great product"

    for (const sentence of sentences) {
      const count = (phrases.get(sentence) || 0) + 1;
      phrases.set(sentence, count);
      if (count === 2) {
        flaggedPhrases.push(sentence);
      }
    }
  }

  // Score decreases with more duplicate phrases
  const duplicatePenalty = Math.min(20, flaggedPhrases.length * 6);
  const duplicatePhrasingScore = Math.max(0, 20 - duplicatePenalty);

  // 2. Burst timing detection
  const dates = reviews
    .map((r) => new Date(r.date).getTime())
    .filter((t) => !isNaN(t))
    .sort((a, b) => a - b);

  const burstPeriods: string[] = [];
  let burstPenalty = 0;

  if (dates.length >= 4) {
    // Check for 40%+ of reviews falling within a 48-hour window
    const windowMs = 48 * 60 * 60 * 1000;
    for (let i = 0; i < dates.length; i++) {
      const windowEnd = dates[i] + windowMs;
      const countInWindow = dates.filter((d) => d >= dates[i] && d <= windowEnd).length;
      if (countInWindow >= Math.max(4, Math.ceil(reviews.length * 0.4))) {
        const startDate = new Date(dates[i]).toISOString().split('T')[0];
        burstPeriods.push(`Spike detected starting ${startDate} (${countInWindow} reviews)`);
        burstPenalty = Math.min(20, Math.round((countInWindow / reviews.length) * 20));
        break;
      }
    }
  }
  const burstTimingScore = Math.max(0, 20 - burstPenalty);

  // 3. Incentivized keywords detection
  const flaggedKeywords: string[] = [];
  let incentivizedCount = 0;

  for (const review of reviews) {
    const textLower = review.text.toLowerCase();
    for (const kw of INCENTIVIZED_KEYWORDS) {
      if (textLower.includes(kw)) {
        incentivizedCount++;
        if (!flaggedKeywords.includes(kw)) {
          flaggedKeywords.push(kw);
        }
        break;
      }
    }
  }

  const incentivizedRatio = reviews.length > 0 ? incentivizedCount / reviews.length : 0;
  const incentivizedPenalty = Math.min(20, Math.round(incentivizedRatio * 40));
  const incentivizedScore = Math.max(0, 20 - incentivizedPenalty);

  // 4. Extreme rating skew detection
  // Natural product distributions have standard deviation, not 100% 5-star with zero substance
  const ratings = reviews.map((r) => r.rating);
  const avgRating = ratings.reduce((a, b) => a + b, 0) / (ratings.length || 1);
  const fiveStarCount = ratings.filter((r) => r === 5).length;
  const fiveStarRatio = fiveStarCount / (ratings.length || 1);

  let ratingSkewPenalty = 0;
  // If >90% are 5-star and average length is < 40 chars, high suspicion of fake positive reviews
  const avgLength = reviews.reduce((acc, r) => acc + r.text.length, 0) / (reviews.length || 1);
  if (reviews.length >= 5 && fiveStarRatio > 0.88 && avgLength < 50) {
    ratingSkewPenalty = 14;
  } else if (reviews.length >= 5 && fiveStarRatio > 0.95) {
    ratingSkewPenalty = 8;
  }
  const ratingSkewScore = Math.max(0, 20 - ratingSkewPenalty);

  const totalDeterministicScore =
    duplicatePhrasingScore + burstTimingScore + incentivizedScore + ratingSkewScore;

  return {
    duplicatePhrasingScore,
    burstTimingScore,
    incentivizedScore,
    ratingSkewScore,
    totalDeterministicScore,
    flaggedPhrases,
    flaggedKeywords,
    burstPeriods,
  };
}

/**
 * Combines deterministic heuristics with an AI judgment factor (0-20)
 * to output the finalized TrustScore structure.
 */
export function buildTrustScore(
  reviews: RawReview[],
  aiJudgmentFactor: number = 18,
): TrustScore {
  const heuristics = analyzeReviewHeuristics(reviews);
  const clampedAiJudgment = Math.max(0, Math.min(20, aiJudgmentFactor));
  const finalScore = Math.min(100, heuristics.totalDeterministicScore + clampedAiJudgment);

  const reasons: string[] = [];
  if (heuristics.duplicatePhrasingScore < 15) {
    reasons.push('Detected repeated phrasing across multiple reviews');
  }
  if (heuristics.burstTimingScore < 15) {
    reasons.push('Unusual clustering of reviews in a short time frame');
  }
  if (heuristics.incentivizedScore < 15) {
    reasons.push(`Contains mentions of incentives (${heuristics.flaggedKeywords.join(', ')})`);
  }
  if (heuristics.ratingSkewScore < 15) {
    reasons.push('Suspiciously uniform rating distribution with minimal review detail');
  }

  const explanation =
    reasons.length > 0
      ? `Trust score reflects: ${reasons.join('; ')}.`
      : 'Reviews appear organic with consistent timing, diverse phrasing, and balanced feedback.';

  return {
    score: finalScore,
    explanation,
    factors: {
      duplicatePhrasing: heuristics.duplicatePhrasingScore,
      burstTiming: heuristics.burstTimingScore,
      incentivizedKeywords: heuristics.incentivizedScore,
      ratingSkew: heuristics.ratingSkewScore,
      aiJudgment: clampedAiJudgment,
    },
  };
}

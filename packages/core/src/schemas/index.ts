import { z } from 'zod';
import { Schema } from 'firebase/ai';

// ---- Zod Schemas (runtime validation) ----

export const RequirementSchema = z.object({
  id: z.string(),
  label: z.string(),
  value: z.string(),
  category: z.enum(['material', 'budget', 'certification', 'style', 'size', 'must-have', 'custom']),
});

export const ParsedRequestSchema = z.object({
  productDescription: z.string(),
  requirements: z.array(RequirementSchema),
  suggestedQuestions: z.array(z.string()).max(2).optional(),
  needsClarification: z.boolean(),
});

export const CandidateListingSchema = z.object({
  title: z.string(),
  url: z.string().url(),
  imageUrl: z.string(),
  seller: z.string(),
  sellerDomain: z.string(),
  price: z.number(),
  currency: z.string(),
  shipping: z.string(),
  returnPolicy: z.string(),
  description: z.string(),
  specs: z.record(z.string()),
});

export const ClaimEvidenceSchema = z.object({
  requirement: z.string(),
  status: z.enum(['pass', 'warning', 'fail']),
  claim: z.string(),
  evidence: z.string(),
  sourceUrl: z.string().optional(),
});

export const SocialPlatformReviewSchema = z.object({
  platform: z.enum(['reddit', 'instagram', 'twitter', 'web']),
  sentimentScore: z.number(),
  mentionCount: z.number(),
  communityQuote: z.string(),
  communitySource: z.string(),
  sentimentTag: z.string(),
});

export const ReviewSummarySchema = z.object({
  topPros: z.array(z.string()),
  topCons: z.array(z.string()),
  recurringComplaints: z.array(z.string()),
  sampleSize: z.number(),
  sourceBreakdown: z.record(z.number()),
  socialReviews: z.array(SocialPlatformReviewSchema).optional(),
  redditSummary: z.string().optional(),
  instagramSummary: z.string().optional(),
  twitterSummary: z.string().optional(),
});

export const TrustScoreSchema = z.object({
  score: z.number().min(0).max(100),
  explanation: z.string(),
  factors: z.object({
    duplicatePhrasing: z.number(),
    burstTiming: z.number(),
    incentivizedKeywords: z.number(),
    ratingSkew: z.number(),
    aiJudgment: z.number(),
  }),
});

export const ProductVerdictSchema = z.object({
  verdict: z.enum(['Buy', 'Maybe', 'Skip']),
  rationale: z.string(),
  claims: z.array(ClaimEvidenceSchema),
  reviewSummary: ReviewSummarySchema,
  trustScore: TrustScoreSchema,
  totalCost: z.number(),
  overBudget: z.boolean(),
});

export const DiscoveryResultSchema = z.object({
  listings: z.array(CandidateListingSchema),
  searchQuery: z.string(),
});

// ---- Firebase Schema equivalents (for structured output) ----

export const CandidateListingFirebaseSchema = Schema.object({
  properties: {
    title: Schema.string(),
    url: Schema.string(),
    imageUrl: Schema.string(),
    seller: Schema.string(),
    sellerDomain: Schema.string(),
    price: Schema.number(),
    currency: Schema.string(),
    shipping: Schema.string(),
    returnPolicy: Schema.string(),
    description: Schema.string(),
    specs: Schema.object({ properties: {} }),
  },
});

export const ClaimEvidenceFirebaseSchema = Schema.object({
  properties: {
    requirement: Schema.string(),
    status: Schema.enumString({ enum: ['pass', 'warning', 'fail'] }),
    claim: Schema.string(),
    evidence: Schema.string(),
    sourceUrl: Schema.string(),
  },
});

export const ReviewSummaryFirebaseSchema = Schema.object({
  properties: {
    topPros: Schema.array({ items: Schema.string() }),
    topCons: Schema.array({ items: Schema.string() }),
    recurringComplaints: Schema.array({ items: Schema.string() }),
    sampleSize: Schema.number(),
    sourceBreakdown: Schema.object({ properties: {} }),
  },
});

export const TrustScoreFirebaseSchema = Schema.object({
  properties: {
    score: Schema.number(),
    explanation: Schema.string(),
    factors: Schema.object({
      properties: {
        duplicatePhrasing: Schema.number(),
        burstTiming: Schema.number(),
        incentivizedKeywords: Schema.number(),
        ratingSkew: Schema.number(),
        aiJudgment: Schema.number(),
      },
    }),
  },
});

export const ProductVerdictFirebaseSchema = Schema.object({
  properties: {
    verdict: Schema.enumString({ enum: ['Buy', 'Maybe', 'Skip'] }),
    rationale: Schema.string(),
    claims: Schema.array({ items: ClaimEvidenceFirebaseSchema }),
    reviewSummary: ReviewSummaryFirebaseSchema,
    trustScore: TrustScoreFirebaseSchema,
    totalCost: Schema.number(),
    overBudget: Schema.boolean(),
  },
});

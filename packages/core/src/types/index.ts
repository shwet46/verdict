export type InferenceSourceType = 'ON_DEVICE' | 'IN_CLOUD';

export type VerdictType = 'Buy' | 'Maybe' | 'Skip';

export type RoutingPreference = 'auto' | 'on-device' | 'cloud';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL: string | null;
  interests: string[];
  budget: { min: number; max: number };
  currency: string;
  preferences: string[];
  routingPref: RoutingPreference;
  onboardingComplete: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Chat {
  id: string;
  title: string;
  createdAt: Date;
  updatedAt: Date;
  requirements: Requirement[];
}

export interface Requirement {
  id: string;
  label: string;
  value: string;
  category: 'material' | 'budget' | 'certification' | 'style' | 'size' | 'must-have' | 'custom';
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  type: 'text' | 'requirements' | 'status' | 'verdict' | 'comparison' | 'suggestions' | 'clarification' | 'error';
  content: string;
  payload?: Record<string, unknown>;
  inferenceSource?: InferenceSourceType;
  groundingMeta?: GroundingMetadata;
  imageUrls?: string[];
  createdAt: Date;
}

export interface GroundingMetadata {
  searchEntryPointHtml?: string;
  searchQueries?: string[];
  groundingChunks?: Array<{
    web?: { uri: string; title: string };
  }>;
}

export interface CandidateListing {
  title: string;
  url: string;
  imageUrl: string;
  seller: string;
  sellerDomain: string;
  price: number;
  currency: string;
  shipping: string;
  returnPolicy: string;
  description: string;
  specs: Record<string, string>;
}

export interface ClaimEvidence {
  requirement: string;
  status: 'pass' | 'warning' | 'fail';
  claim: string;
  evidence: string;
  sourceUrl?: string;
}

export interface SocialPlatformReview {
  platform: 'reddit' | 'instagram' | 'twitter' | 'web';
  sentimentScore: number;
  mentionCount: number;
  communityQuote: string;
  communitySource: string;
  sentimentTag: string;
  sourceUrl?: string;
}

export interface ReviewSummary {
  topPros: string[];
  topCons: string[];
  recurringComplaints: string[];
  sampleSize: number;
  sourceBreakdown: Record<string, number>;
  socialReviews?: SocialPlatformReview[];
  redditSummary?: string;
  instagramSummary?: string;
  twitterSummary?: string;
}

export interface TrustScore {
  score: number;
  explanation: string;
  factors: {
    duplicatePhrasing: number;
    burstTiming: number;
    incentivizedKeywords: number;
    ratingSkew: number;
    aiJudgment: number;
  };
}

export interface ProductVerdict {
  listing: CandidateListing;
  verdict: VerdictType;
  rationale: string;
  claims: ClaimEvidence[];
  reviewSummary: ReviewSummary;
  trustScore: TrustScore;
  totalCost: number;
  overBudget: boolean;
}

export interface Board {
  id: string;
  name: string;
  coverUrls: string[];
  itemCount: number;
  createdAt: Date;
}

export interface BoardItem {
  id: string;
  url: string;
  title: string;
  imageUrl: string;
  seller: string;
  price: number;
  currency: string;
  verdict: ProductVerdict;
  requirements: Requirement[];
  savedAt: Date;
  checkedAt: Date;
}

export interface WatchlistItem {
  id: string;
  itemRef: string;
  url: string;
  lastPrice: number;
  priceChanged: boolean;
  lastCheckedAt: Date;
}

export interface TrendingItem {
  title: string;
  imageUrl: string;
  url: string;
  seller: string;
  sellerDomain: string;
  price: number;
  currency: string;
  verdict: VerdictType;
  trustScore: number;
  category: string;
  saveCount: number;
  checkCount: number;
}

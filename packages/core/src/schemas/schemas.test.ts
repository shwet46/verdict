import { describe, it, expect } from 'vitest';
import {
  RequirementSchema,
  ParsedRequestSchema,
  CandidateListingSchema,
  ClaimEvidenceSchema,
  ReviewSummarySchema,
  TrustScoreSchema,
  ProductVerdictSchema,
} from './index';

describe('Verdict Core Zod Schemas', () => {
  it('validates RequirementSchema', () => {
    const validReq = {
      id: 'req_1',
      label: 'Material',
      value: '316L Stainless Steel',
      category: 'material',
    };
    const parsed = RequirementSchema.safeParse(validReq);
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid category in RequirementSchema', () => {
    const invalidReq = {
      id: 'req_1',
      label: 'Invalid',
      value: 'Value',
      category: 'unknown-category',
    };
    const parsed = RequirementSchema.safeParse(invalidReq);
    expect(parsed.success).toBe(false);
  });

  it('validates ParsedRequestSchema with clarification', () => {
    const parsedReq = {
      productDescription: 'Hypoallergenic hoop earrings',
      requirements: [
        {
          id: 'req_1',
          label: 'Material',
          value: 'Hypoallergenic stainless steel',
          category: 'material',
        },
      ],
      needsClarification: true,
      suggestedQuestions: ['What is your preferred budget?', 'Do you prefer gold-plated or silver finish?'],
    };
    const parsed = ParsedRequestSchema.safeParse(parsedReq);
    expect(parsed.success).toBe(true);
  });

  it('validates CandidateListingSchema', () => {
    const listing = {
      title: 'Minimalist Titanium Huggie Earrings',
      url: 'https://example.com/earrings/titanium-huggie',
      imageUrl: 'https://example.com/images/earring.jpg',
      seller: 'LobeCraft Studio',
      sellerDomain: 'lobecraft.com',
      price: 34.99,
      currency: 'USD',
      shipping: 'Free shipping over $30',
      returnPolicy: '30-day hassle-free returns',
      description: 'Medical grade titanium earrings for sensitive ears.',
      specs: {
        Material: 'Grade 23 Titanium',
        Gauge: '20G (0.8mm)',
        Diameter: '10mm',
      },
    };
    const parsed = CandidateListingSchema.safeParse(listing);
    expect(parsed.success).toBe(true);
  });

  it('validates ProductVerdictSchema with Buy verdict', () => {
    const verdict = {
      verdict: 'Buy',
      rationale: 'Passes all hypoallergenic and budget requirements with verified 316L steel specs.',
      claims: [
        {
          requirement: 'Hypoallergenic',
          status: 'pass',
          claim: 'Made with nickel-free 316L surgical stainless steel',
          evidence: 'Material safety data sheet confirms zero nickel leeching',
          sourceUrl: 'https://example.com/specs',
        },
      ],
      reviewSummary: {
        topPros: ['No allergic reactions', 'Durable finish', 'Secure closure'],
        topCons: ['Smaller than pictured'],
        recurringComplaints: [],
        sampleSize: 142,
        sourceBreakdown: { reddit: 12, store: 130 },
      },
      trustScore: {
        score: 88,
        explanation: 'Reviews appear organic with natural timing and verified buyers.',
        factors: {
          duplicatePhrasing: 18,
          burstTiming: 17,
          incentivizedKeywords: 19,
          ratingSkew: 16,
          aiJudgment: 18,
        },
      },
      totalCost: 34.99,
      overBudget: false,
    };
    const parsed = ProductVerdictSchema.safeParse(verdict);
    expect(parsed.success).toBe(true);
  });
});

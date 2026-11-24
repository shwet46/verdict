import { describe, it, expect } from 'vitest';
import {
  extractUrlAndSellerInfo,
  isVerifiedRealUrl,
  isConversationalQuery,
  extractConstraintsFromText,
  evaluateListingsDeterministic,
} from './tasks';
import type { CandidateListing, ReviewSummary } from '../types';

describe('Verdict Real-Link & Constraint Verification Pipeline', () => {
  describe('extractUrlAndSellerInfo', () => {
    it('extracts seller and domain from Amazon URL', () => {
      const info = extractUrlAndSellerInfo(
        'https://www.amazon.com/dp/B09V3KXJPB?ref=test',
      );
      expect(info).not.toBeNull();
      expect(info?.seller).toBe('Amazon');
      expect(info?.sellerDomain).toBe('amazon.com');
      expect(info?.url).toBe('https://www.amazon.com/dp/B09V3KXJPB?ref=test');
    });

    it('extracts seller and slug title from Quince URL', () => {
      const info = extractUrlAndSellerInfo(
        'https://quince.com/jewelry/14k-gold-huggies',
      );
      expect(info).not.toBeNull();
      expect(info?.seller).toBe('Quince');
      expect(info?.sellerDomain).toBe('quince.com');
      expect(info?.inferredTitle.toLowerCase()).toContain('gold huggie');
    });

    it('returns null when no URL is present', () => {
      expect(extractUrlAndSellerInfo('Looking for solid gold hoops under $100')).toBeNull();
    });
  });

  describe('isVerifiedRealUrl', () => {
    it('rejects fake, placeholder, and synthesized search URLs', () => {
      expect(isVerifiedRealUrl('https://www.meesho.com/p/123fake')).toBe(false);
      expect(isVerifiedRealUrl('https://www.amazon.com/dp/B07FAKE123')).toBe(false);
      expect(isVerifiedRealUrl('https://www.amazon.in/dp/B08XYZ1234')).toBe(false);
      expect(isVerifiedRealUrl('https://example.com/product/1')).toBe(false);
      expect(isVerifiedRealUrl('https://www.amazon.in/s?k=huggies')).toBe(false);
      expect(isVerifiedRealUrl('https://www.google.com/search?q=earrings')).toBe(false);
      expect(isVerifiedRealUrl('not-a-url')).toBe(false);
    });

    it('accepts URLs returned by Google Search Grounding or supplied by the user', () => {
      const groundingUri = 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/AUZIYQ123';
      const userUrl = 'https://www.keychron.com/products/keychron-k2-wireless-mechanical-keyboard';

      expect(isVerifiedRealUrl(groundingUri, [groundingUri])).toBe(true);
      expect(isVerifiedRealUrl(userUrl, [groundingUri], userUrl)).toBe(true);
      // Reject ungrounded fabricated product page when grounding list is provided
      expect(
        isVerifiedRealUrl('https://www.amazon.com/dp/B09REAL999', [groundingUri], userUrl),
      ).toBe(false);
    });
  });

  describe('isConversationalQuery', () => {
    it('identifies conversational questions correctly', () => {
      expect(
        isConversationalQuery('What is the difference between solid 14k gold and gold vermeil?'),
      ).toBe(true);
      expect(isConversationalQuery('Can I wear titanium earrings in the shower?')).toBe(true);
      expect(isConversationalQuery('Hello there!')).toBe(true);
    });

    it('identifies shopping and link verification requests as non-conversational', () => {
      expect(isConversationalQuery('Check https://quince.com/jewelry/14k-gold-huggies')).toBe(false);
      expect(isConversationalQuery('Find me wide toe box trail shoes under $130')).toBe(false);
      expect(isConversationalQuery('Buy hypoallergenic 12mm huggies on Amazon')).toBe(false);
    });
  });

  describe('extractConstraintsFromText', () => {
    it('extracts budget, material, and certification constraints cleanly', () => {
      const parsed = extractConstraintsFromText(
        '316L stainless steel huggie earrings, hypoallergenic and waterproof under ₹999',
      );
      expect(parsed.requirements.some((r) => r.category === 'budget' && r.value.includes('₹999'))).toBe(true);
      expect(parsed.requirements.some((r) => r.category === 'material' && r.value.toLowerCase().includes('steel'))).toBe(true);
      expect(parsed.requirements.some((r) => r.category === 'certification')).toBe(true);
      expect(parsed.requirements.some((r) => r.category === 'must-have')).toBe(true);
    });

    it('preserves user-provided product URL in extracted requirements', () => {
      const targetUrl = 'https://palmonas.com/products/hearts-all-over-hoop-earrings';
      const parsed = extractConstraintsFromText(`Audit this link ${targetUrl} under ₹1200`);
      expect(parsed.requirements.some((r) => r.value === targetUrl)).toBe(true);
      expect(parsed.requirements.some((r) => r.value.includes('1200'))).toBe(true);
    });
  });

  describe('evaluateListingsDeterministic', () => {
    it('flags constraint mismatches and respects budget caps accurately', () => {
      const listings: CandidateListing[] = [
        {
          title: 'Keychron Q1 Pro CNC Aluminum',
          url: 'https://www.keychron.com/products/keychron-q1-pro',
          imageUrl: '',
          seller: 'Keychron',
          sellerDomain: 'keychron.com',
          price: 179,
          currency: 'USD',
          shipping: 'Free',
          returnPolicy: '30 days',
          description: 'Hot-swappable 5-pin sockets with QMK/VIA.',
          specs: { 'Hot-Swap': '5-Pin Sockets', Body: 'CNC Aluminum' },
        },
        {
          title: 'Budget Mechanical Board',
          url: 'https://www.store.example.org/board',
          imageUrl: '',
          seller: 'BudgetStore',
          sellerDomain: 'store.example.org',
          price: 29.99,
          currency: 'USD',
          shipping: 'Free',
          returnPolicy: '14 days',
          description: 'Soldered non hot-swap switches.',
          specs: { Switches: 'Soldered (non hot-swap)' },
        },
      ];

      const reviewsByUrl: Record<string, ReviewSummary> = {
        'https://www.keychron.com/products/keychron-q1-pro': {
          topPros: ['Solid aluminum chassis', 'Reliable QMK/VIA support'],
          topCons: ['Heavy desktop footprint'],
          recurringComplaints: [],
          sampleSize: 42,
          sourceBreakdown: { reddit: 12, store: 30 },
          socialReviews: [
            {
              platform: 'reddit',
              communitySource: 'r/MechanicalKeyboards',
              communityQuote: 'Great build quality and gasket feel for the price.',
              sentimentScore: 90,
              mentionCount: 12,
              sentimentTag: 'Community Consensus',
            },
          ],
        },
      };

      const grouped = evaluateListingsDeterministic(
        listings,
        [
          { id: 'r1', label: 'Firmware & PCB', value: 'Hot-swappable switches', category: 'custom' },
          { id: 'r2', label: 'Budget', value: 'Under $200', category: 'budget' },
        ],
        reviewsByUrl,
      );

      expect(grouped['keychron.com'][0].verdict).toBe('Buy');
      expect(grouped['keychron.com'][0].reviewSummary.socialReviews?.[0].communitySource).toBe(
        'r/MechanicalKeyboards',
      );
      expect(grouped['store.example.org'][0].verdict).toBe('Skip');
      expect(grouped['store.example.org'][0].rationale.toLowerCase()).toContain('hot-swap');
    });
  });
});

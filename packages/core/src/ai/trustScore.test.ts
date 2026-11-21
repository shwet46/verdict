import { describe, it, expect } from 'vitest';
import { analyzeReviewHeuristics, buildTrustScore } from './trustScore';

describe('Deterministic Trust Score Heuristics', () => {
  it('penalizes duplicate phrasing across reviews', () => {
    const reviews = [
      {
        id: '1',
        text: 'These earrings are completely hypoallergenic and lightweight on the ears.',
        rating: 5,
        date: '2026-01-01',
      },
      {
        id: '2',
        text: 'These earrings are completely hypoallergenic and lightweight on the ears.',
        rating: 5,
        date: '2026-01-02',
      },
      {
        id: '3',
        text: 'Very comfortable everyday studs.',
        rating: 4,
        date: '2026-01-03',
      },
    ];

    const result = analyzeReviewHeuristics(reviews);
    expect(result.flaggedPhrases.length).toBeGreaterThan(0);
    expect(result.duplicatePhrasingScore).toBeLessThan(20);
  });

  it('detects incentivized keywords such as sponsored and free product', () => {
    const reviews = [
      {
        id: '1',
        text: 'I received this free product in exchange for an honest review.',
        rating: 5,
        date: '2026-01-01',
      },
      {
        id: '2',
        text: 'Sponsored post: love the finish and quality.',
        rating: 5,
        date: '2026-01-02',
      },
    ];

    const result = analyzeReviewHeuristics(reviews);
    expect(result.flaggedKeywords).toContain('free product');
    expect(result.flaggedKeywords).toContain('sponsored');
    expect(result.incentivizedScore).toBeLessThan(15);
  });

  it('detects review burst spikes within a 48h period', () => {
    const reviews = [
      { id: '1', text: 'Review 1 with adequate detail for checking.', rating: 5, date: '2026-02-01T10:00:00Z' },
      { id: '2', text: 'Review 2 with adequate detail for checking.', rating: 5, date: '2026-02-01T11:00:00Z' },
      { id: '3', text: 'Review 3 with adequate detail for checking.', rating: 5, date: '2026-02-01T12:00:00Z' },
      { id: '4', text: 'Review 4 with adequate detail for checking.', rating: 5, date: '2026-02-01T13:00:00Z' },
      { id: '5', text: 'Review 5 with adequate detail for checking.', rating: 5, date: '2026-02-01T14:00:00Z' },
      { id: '6', text: 'Review 6 with adequate detail for checking.', rating: 4, date: '2026-02-28T10:00:00Z' },
    ];

    const result = analyzeReviewHeuristics(reviews);
    expect(result.burstPeriods.length).toBeGreaterThan(0);
    expect(result.burstTimingScore).toBeLessThan(20);
  });

  it('produces a normalized TrustScore object with explanation', () => {
    const reviews = [
      { id: '1', text: 'Solid 316L stainless steel, does not turn green after 3 weeks of daily wear.', rating: 5, date: '2026-01-10' },
      { id: '2', text: 'A bit smaller than expected from photos, but comfortable clasp.', rating: 4, date: '2026-01-15' },
      { id: '3', text: 'Good for sensitive lobes. No itching or redness.', rating: 5, date: '2026-01-22' },
    ];

    const score = buildTrustScore(reviews, 18);
    expect(score.score).toBeGreaterThanOrEqual(0);
    expect(score.score).toBeLessThanOrEqual(100);
    expect(score.factors).toBeDefined();
    expect(score.explanation).toBeTypeOf('string');
  });
});

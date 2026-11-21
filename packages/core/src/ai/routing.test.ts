import { describe, it, expect, vi } from 'vitest';
import { resolveInferenceMode } from './routing';

describe('Hybrid Routing Policy', () => {
  it('honors user override for on-device only', () => {
    const decision = resolveInferenceMode('parseRequest', 'on-device');
    expect(decision.mode).toBe('ONLY_ON_DEVICE');
    expect(decision.reason).toContain('User preference: on-device only');
  });

  it('honors user override for cloud only even for on-device friendly tasks', () => {
    const decision = resolveInferenceMode('claimCheck', 'cloud');
    expect(decision.mode).toBe('ONLY_IN_CLOUD');
    expect(decision.reason).toContain('User preference: cloud only');
  });

  it('routes discoverProducts strictly to cloud for Search Grounding', () => {
    const decision = resolveInferenceMode('discoverProducts', 'auto');
    expect(decision.mode).toBe('ONLY_IN_CLOUD');
    expect(decision.reason).toContain('Google Search grounding required');
  });

  it('defaults parseRequest and claimCheck to PREFER_ON_DEVICE', () => {
    const parseDecision = resolveInferenceMode('parseRequest', 'auto');
    expect(parseDecision.mode).toBe('PREFER_ON_DEVICE');

    const claimDecision = resolveInferenceMode('claimCheck', 'auto');
    expect(claimDecision.mode).toBe('PREFER_ON_DEVICE');
  });

  it('routes to cloud when token count exceeds Remote Config threshold', () => {
    const decision = resolveInferenceMode('parseRequest', 'auto', {
      estimatedTokens: 2500,
    });
    expect(decision.mode).toBe('PREFER_IN_CLOUD');
  });

  it('routes boardQA to cloud when board size exceeds limit', () => {
    const decision = resolveInferenceMode('boardQA', 'auto', {
      boardItemCount: 25,
    });
    expect(decision.mode).toBe('ONLY_IN_CLOUD');
  });

  it('keeps boardQA on-device for small boards', () => {
    const decision = resolveInferenceMode('boardQA', 'auto', {
      boardItemCount: 4,
    });
    expect(decision.mode).toBe('PREFER_ON_DEVICE');
  });
});

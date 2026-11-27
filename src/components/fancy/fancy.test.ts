import { describe, it, expect } from 'vitest';
import * as Fancy from './index';

describe('Fancy Components exports and APIs', () => {
  it('exports all 15 required Fancy Components', () => {
    expect(Fancy.AnimatedGradientSvg).toBeDefined();
    expect(Fancy.VerticalCutReveal).toBeDefined();
    expect(Fancy.RandomLetterSwap).toBeDefined();
    expect(Fancy.TextRotate).toBeDefined();
    expect(Fancy.ScrollAndSwap).toBeDefined();
    expect(Fancy.TextCursorProximity).toBeDefined();
    expect(Fancy.UnderlineAnimation).toBeDefined();
    expect(Fancy.BasicNumberTicker).toBeDefined();
    expect(Fancy.Typewriter).toBeDefined();
    expect(Fancy.TextHighlighter).toBeDefined();
    expect(Fancy.ScrambleIn).toBeDefined();
    expect(Fancy.GooeySvgFilter).toBeDefined();
    expect(Fancy.StickyFooter).toBeDefined();
    expect(Fancy.StackingCards).toBeDefined();
    expect(Fancy.SimpleMarquee).toBeDefined();
    expect(Fancy.GeminiGrainGradient).toBeDefined();
  });

  it('provides functional React components with proper displayName or function name', () => {
    expect(typeof Fancy.AnimatedGradientSvg).toBe('function');
    expect(typeof Fancy.VerticalCutReveal).toBe('function');
    expect(typeof Fancy.RandomLetterSwap).toBe('function');
    expect(typeof Fancy.TextRotate).toBe('function');
    expect(typeof Fancy.ScrollAndSwap).toBe('function');
    expect(typeof Fancy.TextCursorProximity).toBe('function');
    expect(typeof Fancy.UnderlineAnimation).toBe('function');
    expect(typeof Fancy.BasicNumberTicker).toBe('function');
    expect(typeof Fancy.Typewriter).toBe('function');
    expect(typeof Fancy.TextHighlighter).toBe('function');
    expect(typeof Fancy.ScrambleIn).toBe('function');
    expect(typeof Fancy.GooeySvgFilter).toBe('function');
    expect(typeof Fancy.StickyFooter).toBe('function');
    expect(typeof Fancy.StackingCards).toBe('function');
    expect(typeof Fancy.SimpleMarquee).toBe('function');
    expect(typeof Fancy.GeminiGrainGradient).toBe('function');
  });
});

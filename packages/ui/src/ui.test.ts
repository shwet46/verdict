import { describe, it, expect } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { ProductVerdict } from '@verdict/core';
import * as UI from './index';

describe('@verdict/ui component exports and contracts', () => {
  it('exports all core chat and page components', () => {
    expect(UI.ChatInputPill).toBeDefined();
    expect(UI.UserMessageBubble).toBeDefined();
    expect(UI.AssistantMessage).toBeDefined();
    expect(UI.ChatSidebar).toBeDefined();
    expect(UI.BoardCard).toBeDefined();
    expect(UI.VerdictBadge).toBeDefined();
    expect(UI.VerdictCard).toBeDefined();
    expect(UI.RequirementChipsBar).toBeDefined();
    expect(UI.StatusStream).toBeDefined();
    expect(UI.InferenceBadge).toBeDefined();
    expect(UI.VerdictLogo).toBeDefined();
    expect(UI.MarkdownContent).toBeDefined();
  });

  it('provides functional React components', () => {
    expect(typeof UI.ChatInputPill).toBe('function');
    expect(typeof UI.UserMessageBubble).toBe('function');
    expect(typeof UI.AssistantMessage).toBe('function');
    expect(typeof UI.ChatSidebar).toBe('function');
    expect(typeof UI.BoardCard).toBe('function');
    expect(typeof UI.VerdictBadge).toBe('function');
    expect(typeof UI.VerdictCard).toBe('function');
    expect(typeof UI.RequirementChipsBar).toBe('function');
    expect(typeof UI.StatusStream).toBe('function');
    expect(typeof UI.InferenceBadge).toBe('function');
    expect(typeof UI.VerdictLogo).toBe('function');
  });

  it('exports VERDICT_STEPS with 4 sequential verification pipeline stages', () => {
    expect(UI.VERDICT_STEPS).toBeDefined();
    expect(UI.VERDICT_STEPS).toHaveLength(4);
    expect(UI.VERDICT_STEPS[0]).toContain('Understanding your request');
  });
});

describe('VerdictCard missing-data rendering', () => {
  const baseVerdict: ProductVerdict = {
    listing: {
      title: 'Minimalist Stainless Steel Hoops',
      url: 'https://example-store.com/products/hoops',
      imageUrl: '',
      seller: 'Example Store',
      sellerDomain: 'example-store.com',
      price: 0,
      currency: 'INR',
      shipping: 'Check seller page',
      returnPolicy: 'See seller listing',
      description: '',
      specs: {},
    },
    verdict: 'Maybe',
    rationale: 'Verified listing specs from store page.',
    claims: [],
    reviewSummary: {
      topPros: [],
      topCons: [],
      recurringComplaints: [],
      sampleSize: 0,
      sourceBreakdown: {},
      socialReviews: [],
    },
    trustScore: {
      score: 75,
      explanation: 'Grounded in product page data.',
      factors: {
        duplicatePhrasing: 15,
        burstTiming: 15,
        incentivizedKeywords: 15,
        ratingSkew: 15,
        aiJudgment: 15,
      },
    },
    totalCost: 0,
    overBudget: false,
  };

  it('omits photo container and empty/placeholder sections when data is unavailable', () => {
    const html = renderToStaticMarkup(
      React.createElement(UI.VerdictCard, { verdict: baseVerdict }),
    );

    expect(html).not.toContain('<img');
    expect(html).not.toContain('h-24 w-24');
    expect(html).not.toContain('Check seller');
    expect(html).not.toContain('See seller listing');
    expect(html).not.toContain('Claim vs. Evidence Check');
    expect(html).not.toContain('Review breakdown');
    expect(html).not.toContain('None highlighted yet');
    expect(html).not.toContain('None reported in found reviews');
    expect(html).not.toContain('No recurring complaint pattern found');
    expect(html).toContain('Minimalist Stainless Steel Hoops');
    expect(html).toContain('75/100');
  });

  it('renders photo and only populated review columns when available', () => {
    const html = renderToStaticMarkup(
      React.createElement(UI.VerdictCard, {
        verdict: {
          ...baseVerdict,
          listing: {
            ...baseVerdict.listing,
            imageUrl: 'https://cdn.example-store.com/hoops.jpg',
            price: 899,
            shipping: 'Free delivery',
          },
          totalCost: 899,
          reviewSummary: {
            ...baseVerdict.reviewSummary,
            sampleSize: 42,
            topPros: ['316L steel verified'],
            topCons: [],
            recurringComplaints: [],
          },
        },
      }),
    );

    expect(html).toContain('<img');
    expect(html).toContain('https://cdn.example-store.com/hoops.jpg');
    expect(html).toContain('₹899');
    expect(html).toContain('Free delivery');
    expect(html).toContain('42 reviews');
    expect(html).toContain('Top pros');
    expect(html).toContain('316L steel verified');
    expect(html).not.toContain('Top cons');
    expect(html).not.toContain('Recurring complaints');
  });
});

describe('UserMessageBubble image preview', () => {
  it('uses a generic label when the uploaded image has no filename', () => {
    const html = renderToStaticMarkup(
      React.createElement(UI.UserMessageBubble, {
        content: '',
        imageUrls: ['data:image/png;base64,abc'],
      }),
    );

    expect(html).toContain('Uploaded image');
    expect(html).not.toContain('pinterest-huggie-reference');
  });
});

describe('AssistantMessage sources', () => {
  it('omits Reddit sources while keeping other grounding links visible', () => {
    const html = renderToStaticMarkup(
      React.createElement(UI.AssistantMessage, {
        content: 'Search results',
        groundingMeta: {
          groundingChunks: [
            {
              web: {
                uri: 'https://store.example/products/item',
                title: 'Product listing',
              },
            },
            {
              web: {
                uri: 'https://www.reddit.com/r/example/comments/123',
                title: 'Buyer discussion',
              },
            },
            {
              web: {
                uri: 'https://vertexaisearch.cloud.google.com/grounding-api-redirect/abc',
                title: 'r/example',
              },
            },
          ],
        },
      }),
    );

    expect(html).toContain('Product listing');
    expect(html).not.toContain('Buyer discussion');
    expect(html).not.toContain('r/example');
  });
});

describe('MarkdownContent formatting and rendering', () => {
  it('correctly parses bold, italic, code, links and emoji labels without raw asterisks', () => {
    const rawText =
      "Audited 5 live products matching **Women's black pointed-toe block heel Chelsea ankle boots** against your constraints, seller pages, and community discussions. 🔍 **Top Match**: **Metro Women Black Pointed Toe Comfort Block Heel Chelsea Boots** on **Metro** (₹1,875) — Verdict: **Buy** (Trust score: **80/100**). 📱 **Reviews & Reddit Check**: Verified specifications from live search results; review sample size on third-party forums was limited. 💰 **Budget Check (Under ₹2,000)**: Top verified match from **Metro** (₹1,875) aligns with your budget. Click any product title or **View Real Product** link below to open the verified page:";

    const html = renderToStaticMarkup(
      React.createElement(UI.MarkdownContent, { content: rawText }),
    );

    // Ensure raw double asterisks are completely eliminated
    expect(html).not.toContain('**');

    // Ensure bold spans are rendered
    expect(html).toContain('Top Match');
    expect(html).toContain('Metro Women Black Pointed Toe Comfort Block Heel Chelsea Boots');
    expect(html).toContain('Metro');
    expect(html).toContain('Buy');
    expect(html).toContain('80/100');
    expect(html).toContain('Reviews &amp; Reddit Check');
    expect(html).toContain('Budget Check (Under ₹2,000)');
    expect(html).toContain('View Real Product');
    expect(html).toContain('font-semibold text-white');
  });

  it('renders code fences, headings, lists, blockquotes, and links properly', () => {
    const markdown = `# Title
## Subtitle
> This is a quote

- Item 1
- Item 2 with \`inline code\` and a [link](https://example.com)

\`\`\`json
{ "key": "value" }
\`\`\`
`;

    const html = renderToStaticMarkup(
      React.createElement(UI.MarkdownContent, { content: markdown }),
    );

    expect(html).toContain('<h1');
    expect(html).toContain('Title</h1>');
    expect(html).toContain('<h2');
    expect(html).toContain('Subtitle</h2>');
    expect(html).toContain('<blockquote');
    expect(html).toContain('This is a quote');
    expect(html).toContain('<ul');
    expect(html).toContain('<li');
    expect(html).toContain('Item 1</li>');
    expect(html).toContain('inline code</code>');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('<pre');
    expect(html).toContain('{ &quot;key&quot;: &quot;value&quot; }');
  });

  it('renders streaming cursor when isStreaming is true', () => {
    const html = renderToStaticMarkup(
      React.createElement(UI.MarkdownContent, {
        content: 'Streaming test',
        isStreaming: true,
      }),
    );

    expect(html).toContain('Streaming test');
    expect(html).toContain('animate-pulse');
  });
});

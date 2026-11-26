import { describe, it, expect, beforeEach } from 'vitest';
import {
  getLocalBoards,
  createLocalBoard,
  saveLocalBoard,
  deleteLocalBoard,
  getLocalBoardItems,
  saveItemToLocalBoard,
  removeLocalBoardItem,
  getChatVerdicts,
} from './boardService';
import { saveLocalChat, saveLocalChatMessage } from './chatService';
import type { ProductVerdict, ChatMessage } from '../types';

describe('boardService local boards & chat verdict extraction', () => {
  const store: Record<string, string> = {};

  beforeEach(() => {
    for (const k of Object.keys(store)) delete store[k];

    (globalThis as any).window = {
      dispatchEvent: () => true,
      addEventListener: () => {},
      removeEventListener: () => {},
    };

    (globalThis as any).localStorage = {
      getItem: (key: string) => store[key] ?? null,
      setItem: (key: string, val: string) => {
        store[key] = val;
      },
      removeItem: (key: string) => {
        delete store[key];
      },
      clear: () => {
        for (const k of Object.keys(store)) delete store[k];
      },
    };
  });

  const mockVerdict: ProductVerdict = {
    listing: {
      title: 'Minimalist Steel Ring',
      url: 'https://example.com/ring',
      imageUrl: 'https://example.com/ring.jpg',
      seller: 'Minimalist Co',
      sellerDomain: 'example.com',
      price: 49,
      currency: 'USD',
      shipping: 'Free',
      returnPolicy: '30 days',
      description: 'Steel band ring',
      specs: {},
    },
    verdict: 'Buy',
    rationale: 'High quality materials.',
    claims: [],
    reviewSummary: {
      topPros: ['Durable'],
      topCons: [],
      recurringComplaints: [],
      sampleSize: 10,
      sourceBreakdown: {},
      socialReviews: [],
    },
    trustScore: {
      score: 88,
      explanation: 'Verified listing',
      factors: {
        duplicatePhrasing: 18,
        burstTiming: 18,
        incentivizedKeywords: 17,
        ratingSkew: 18,
        aiJudgment: 17,
      },
    },
    totalCost: 49,
    overBudget: false,
  };

  it('manages local boards lifecycle', () => {
    const initial = getLocalBoards();
    expect(initial.length).toBeGreaterThanOrEqual(1);

    const createdId = createLocalBoard('Jewelry Collection');
    const boards = getLocalBoards();
    const created = boards.find((b) => b.id === createdId);
    expect(created).toBeDefined();
    expect(created?.name).toBe('Jewelry Collection');

    if (created) {
      saveLocalBoard({ ...created, name: 'Fine Jewelry' });
      expect(getLocalBoards().find((b) => b.id === createdId)?.name).toBe('Fine Jewelry');
    }

    deleteLocalBoard(createdId);
    expect(getLocalBoards().find((b) => b.id === createdId)).toBeUndefined();
  });

  it('saves and removes items from local boards', () => {
    const boardId = createLocalBoard('Watchlist');
    expect(getLocalBoardItems(boardId)).toHaveLength(0);

    const itemId = saveItemToLocalBoard(boardId, mockVerdict);
    expect(itemId).toBeTruthy();

    const items = getLocalBoardItems(boardId);
    expect(items).toHaveLength(1);
    expect(items[0].title).toBe('Minimalist Steel Ring');
    expect(items[0].url).toBe('https://example.com/ring');

    // Updating board item count & cover
    const board = getLocalBoards().find((b) => b.id === boardId);
    expect(board?.itemCount).toBe(1);
    expect(board?.coverUrls).toContain('https://example.com/ring.jpg');

    removeLocalBoardItem(boardId, itemId);
    expect(getLocalBoardItems(boardId)).toHaveLength(0);
    const updatedBoard = getLocalBoards().find((b) => b.id === boardId);
    expect(updatedBoard?.itemCount).toBe(0);
  });

  it('extracts product verdicts across chat history via getChatVerdicts', async () => {
    saveLocalChat({
      id: 'chat_ring_123',
      title: 'Titanium and Steel Rings Search',
      requirements: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const msg: ChatMessage = {
      id: 'msg_1',
      role: 'model',
      type: 'verdict',
      content: 'Found product:',
      payload: {
        groupedVerdicts: {
          'example.com': [mockVerdict],
        },
      },
      createdAt: new Date(),
    };
    saveLocalChatMessage('chat_ring_123', msg);

    const extracted = await getChatVerdicts();
    expect(extracted.length).toBeGreaterThanOrEqual(1);
    const found = extracted.find((e) => e.verdict.listing.url === 'https://example.com/ring');
    expect(found).toBeDefined();
    expect(found?.chatId).toBe('chat_ring_123');
    expect(found?.chatTitle).toBe('Titanium and Steel Rings Search');
    expect(found?.verdict.verdict).toBe('Buy');
  });
});

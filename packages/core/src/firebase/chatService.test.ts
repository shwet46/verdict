import { describe, it, expect, beforeEach } from 'vitest';
import {
  getLocalChats,
  saveLocalChat,
  updateLocalChatTitle,
  removeUndefined,
  safeParseDate,
} from './chatService';
import type { Chat } from '../types';

describe('chatService local chats & title updates', () => {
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

  it('saves and updates local chat title', () => {
    const chat: Chat = {
      id: 'test_chat_1',
      title: 'Original Title',
      requirements: [],
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    saveLocalChat(chat);
    expect(getLocalChats()).toHaveLength(1);
    expect(getLocalChats()[0].title).toBe('Original Title');

    updateLocalChatTitle('test_chat_1', 'Renamed Verification Title');
    const updated = getLocalChats();
    expect(updated).toHaveLength(1);
    expect(updated[0].title).toBe('Renamed Verification Title');
  });

  it('removes undefined fields cleanly for Firestore payloads', () => {
    const dirty = {
      title: 'Valid Title',
      requirements: undefined,
      nested: {
        a: 1,
        b: undefined,
      },
      list: [1, undefined, 3],
    };

    const clean = removeUndefined(dirty);
    expect(clean).toEqual({
      title: 'Valid Title',
      nested: { a: 1 },
      list: [1, 3],
    });
  });

  it('safely parses dates from various formats preventing Invalid Date', () => {
    // 1. undefined or null
    expect(Number.isNaN(safeParseDate(undefined).getTime())).toBe(false);
    expect(Number.isNaN(safeParseDate(null).getTime())).toBe(false);

    // 2. Serialized Firestore Timestamp object
    const firestoreTimestampObj = { seconds: 1732665000, nanoseconds: 0 };
    const parsedTs = safeParseDate(firestoreTimestampObj);
    expect(Number.isNaN(parsedTs.getTime())).toBe(false);
    expect(parsedTs.getTime()).toBe(1732665000000);

    // 3. ISO String
    const isoDate = '2026-11-26T18:30:00.000Z';
    const parsedIso = safeParseDate(isoDate);
    expect(Number.isNaN(parsedIso.getTime())).toBe(false);
    expect(parsedIso.toISOString()).toBe(isoDate);

    // 4. Invalid date string
    const invalidParsed = safeParseDate('not-a-valid-date');
    expect(Number.isNaN(invalidParsed.getTime())).toBe(false);

    // 5. Epoch milliseconds
    const epoch = 1732665000000;
    expect(safeParseDate(epoch).getTime()).toBe(epoch);
  });
});

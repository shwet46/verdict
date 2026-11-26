import {
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  doc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  Timestamp,
  boardsCollection,
  boardDoc,
  boardItemsCollection,
  chatsCollection,
  messagesCollection,
  getFirestoreDb,
} from './firestore';
import { getLocalChats, getLocalChatMessages, safeParseDate } from './chatService';
import { createModel, getInferenceSource } from '../ai/client';
import { resolveInferenceMode } from '../ai/routing';
import type {
  Board,
  BoardItem,
  ProductVerdict,
  Requirement,
  InferenceSourceType,
  RoutingPreference,
} from '../types';

export async function createBoard(
  uid: string,
  name: string = 'Wishlist',
): Promise<string> {
  const col = boardsCollection(uid);
  const docRef = await addDoc(col, {
    name,
    coverUrls: [],
    itemCount: 0,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateBoard(
  uid: string,
  boardId: string,
  name: string,
): Promise<void> {
  const ref = boardDoc(uid, boardId);
  await updateDoc(ref, { name });
}

export async function deleteBoard(uid: string, boardId: string): Promise<void> {
  // Delete all items inside board
  const itemsRef = boardItemsCollection(uid, boardId);
  const itemsSnap = await getDocs(itemsRef);
  const deletePromises = itemsSnap.docs.map((d) => deleteDoc(d.ref));
  await Promise.all(deletePromises);

  // Delete board doc
  const ref = boardDoc(uid, boardId);
  await deleteDoc(ref);
}

export function subscribeUserBoards(
  uid: string,
  callback: (boards: Board[]) => void,
): () => void {
  const q = query(boardsCollection(uid), orderBy('createdAt', 'desc'));

  return onSnapshot(
    q,
    (snap) => {
      const boards: Board[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: d.name || 'Untitled Board',
          coverUrls: d.coverUrls || [],
          itemCount: d.itemCount || 0,
          createdAt: safeParseDate(d.createdAt),
        };
      });
      callback(boards);
    },
    (err) => {
      console.warn('subscribeUserBoards error:', err);
    },
  );
}

export function subscribeBoardItems(
  uid: string,
  boardId: string,
  callback: (items: BoardItem[]) => void,
): () => void {
  const q = query(boardItemsCollection(uid, boardId), orderBy('savedAt', 'desc'));

  return onSnapshot(
    q,
    (snap) => {
      const items: BoardItem[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          url: d.url,
          title: d.title,
          imageUrl: d.imageUrl,
          seller: d.seller,
          price: d.price,
          currency: d.currency || 'USD',
          verdict: d.verdict,
          requirements: d.requirements || [],
          savedAt: safeParseDate(d.savedAt),
          checkedAt: safeParseDate(d.checkedAt),
        };
      });
      callback(items);
    },
    (err) => {
      console.warn('subscribeBoardItems error:', err);
    },
  );
}

export async function saveItemToBoard(
  uid: string,
  boardId: string,
  verdict: ProductVerdict,
  requirements: Requirement[] = [],
): Promise<string> {
  const col = boardItemsCollection(uid, boardId);
  const docRef = await addDoc(col, {
    uid,
    url: verdict.listing.url,
    title: verdict.listing.title,
    imageUrl: verdict.listing.imageUrl,
    seller: verdict.listing.seller,
    price: verdict.listing.price,
    currency: verdict.listing.currency,
    verdict,
    requirements,
    savedAt: serverTimestamp(),
    checkedAt: serverTimestamp(),
  });

  // Update board cover photo and item count
  const bRef = boardDoc(uid, boardId);
  const bSnap = await getDoc(bRef);
  if (bSnap.exists()) {
    const data = bSnap.data();
    const existingCovers: string[] = data.coverUrls || [];
    if (!existingCovers.includes(verdict.listing.imageUrl) && existingCovers.length < 4) {
      existingCovers.push(verdict.listing.imageUrl);
    }
    await updateDoc(bRef, {
      coverUrls: existingCovers,
      itemCount: (data.itemCount || 0) + 1,
    });
  }

  return docRef.id;
}

export async function removeItemFromBoard(
  uid: string,
  boardId: string,
  itemId: string,
): Promise<void> {
  const itemRef = doc(getFirestoreDb(), 'users', uid, 'boards', boardId, 'items', itemId);
  await deleteDoc(itemRef);

  // Decrement item count
  const bRef = boardDoc(uid, boardId);
  const bSnap = await getDoc(bRef);
  if (bSnap.exists()) {
    const data = bSnap.data();
    await updateDoc(bRef, {
      itemCount: Math.max(0, (data.itemCount || 1) - 1),
    });
  }
}

/**
 * 10. boardQA: Asks AI questions about saved board items.
 * Uses PREFER_ON_DEVICE for small boards (<= Remote Config limit, default 10)
 * and ONLY_IN_CLOUD for large boards.
 */
export async function runBoardQA(
  boardName: string,
  items: BoardItem[],
  question: string,
  userPref: RoutingPreference = 'auto',
): Promise<{ answer: string; inferenceSource: InferenceSourceType }> {
  const { mode } = resolveInferenceMode('boardQA', userPref, {
    boardItemCount: items.length,
  });

  const model = createModel(mode, {
    systemInstruction: `You are Verdict's Board Assistant.
Answer questions about products saved in the user's board named "${boardName}".
Provide comparative analysis, budget summaries, pros & cons trade-offs, and clear recommendations based on the verified data.
Keep answers concise, actionable, and reference specific product titles.`,
  });

  const itemsContext = items.map((it, idx) => ({
    index: idx + 1,
    title: it.title,
    seller: it.seller,
    price: `${it.price} ${it.currency}`,
    verdict: it.verdict.verdict,
    trustScore: it.verdict.trustScore.score,
    topPros: it.verdict.reviewSummary.topPros,
    topCons: it.verdict.reviewSummary.topCons,
  }));

  const prompt = `Board: ${boardName} (${items.length} saved products)
Items in Board:
${JSON.stringify(itemsContext, null, 2)}

User Question: ${question}`;

  const result = await model.generateContent(prompt);
  const response = result.response;
  const inferenceSource = getInferenceSource(response);

  return {
    answer: response.text(),
    inferenceSource,
  };
}

export interface ChatVerdictItem {
  verdict: ProductVerdict;
  chatId: string;
  chatTitle: string;
}

const LOCAL_BOARDS_KEY = 'verdict_local_boards';
const LOCAL_BOARD_ITEMS_KEY_PREFIX = 'verdict_local_board_items_';

export function getLocalBoards(): Board[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_BOARDS_KEY);
    if (!raw) {
      const defaultBoards: Board[] = [
        {
          id: 'board-default-wishlist',
          name: 'Wishlist',
          coverUrls: [],
          itemCount: 0,
          createdAt: new Date(),
        },
      ];
      localStorage.setItem(LOCAL_BOARDS_KEY, JSON.stringify(defaultBoards));
      return defaultBoards;
    }
    const parsed = JSON.parse(raw);
    return parsed.map((b: any) => ({
      ...b,
      createdAt: safeParseDate(b.createdAt),
    }));
  } catch {
    return [];
  }
}

export function saveLocalBoard(board: Board): void {
  if (typeof window === 'undefined') return;
  try {
    const boards = getLocalBoards();
    const filtered = boards.filter((b) => b.id !== board.id);
    const updated = [board, ...filtered];
    localStorage.setItem(LOCAL_BOARDS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('verdict_boards_updated'));
  } catch (err) {
    console.warn('saveLocalBoard error:', err);
  }
}

export function createLocalBoard(name: string): string {
  const newId = `board-${Date.now()}`;
  const newBoard: Board = {
    id: newId,
    name: name.trim() || 'Untitled Board',
    coverUrls: [],
    itemCount: 0,
    createdAt: new Date(),
  };
  saveLocalBoard(newBoard);
  return newId;
}

export function deleteLocalBoard(boardId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const boards = getLocalBoards().filter((b) => b.id !== boardId);
    localStorage.setItem(LOCAL_BOARDS_KEY, JSON.stringify(boards));
    localStorage.removeItem(`${LOCAL_BOARD_ITEMS_KEY_PREFIX}${boardId}`);
    window.dispatchEvent(new CustomEvent('verdict_boards_updated'));
  } catch (err) {
    console.warn('deleteLocalBoard error:', err);
  }
}

export function getLocalBoardItems(boardId: string): BoardItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${LOCAL_BOARD_ITEMS_KEY_PREFIX}${boardId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return parsed.map((item: any) => ({
      ...item,
      savedAt: safeParseDate(item.savedAt),
      checkedAt: safeParseDate(item.checkedAt),
    }));
  } catch {
    return [];
  }
}

export function saveItemToLocalBoard(
  boardId: string,
  verdict: ProductVerdict,
  requirements: Requirement[] = [],
): string {
  if (typeof window === 'undefined') return '';
  try {
    const existingItems = getLocalBoardItems(boardId);
    const alreadyExists = existingItems.find((i) => i.url === verdict.listing.url);
    if (alreadyExists) return alreadyExists.id;

    const itemId = `item-${Date.now()}`;
    const newItem: BoardItem = {
      id: itemId,
      url: verdict.listing.url,
      title: verdict.listing.title,
      imageUrl: verdict.listing.imageUrl,
      seller: verdict.listing.seller,
      price: verdict.listing.price,
      currency: verdict.listing.currency || 'USD',
      verdict,
      requirements,
      savedAt: new Date(),
      checkedAt: new Date(),
    };

    const updatedItems = [newItem, ...existingItems];
    localStorage.setItem(
      `${LOCAL_BOARD_ITEMS_KEY_PREFIX}${boardId}`,
      JSON.stringify(updatedItems),
    );

    const boards = getLocalBoards();
    const board = boards.find((b) => b.id === boardId);
    if (board) {
      if (
        verdict.listing.imageUrl &&
        !board.coverUrls.includes(verdict.listing.imageUrl) &&
        board.coverUrls.length < 4
      ) {
        board.coverUrls.push(verdict.listing.imageUrl);
      }
      board.itemCount = updatedItems.length;
      saveLocalBoard(board);
    }

    window.dispatchEvent(new CustomEvent('verdict_boards_updated'));
    return itemId;
  } catch (err) {
    console.warn('saveItemToLocalBoard error:', err);
    return '';
  }
}

export function removeLocalBoardItem(boardId: string, itemId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const items = getLocalBoardItems(boardId).filter((i) => i.id !== itemId);
    localStorage.setItem(
      `${LOCAL_BOARD_ITEMS_KEY_PREFIX}${boardId}`,
      JSON.stringify(items),
    );

    const boards = getLocalBoards();
    const board = boards.find((b) => b.id === boardId);
    if (board) {
      board.itemCount = items.length;
      saveLocalBoard(board);
    }
    window.dispatchEvent(new CustomEvent('verdict_boards_updated'));
  } catch (err) {
    console.warn('removeLocalBoardItem error:', err);
  }
}

export async function getChatVerdicts(uid?: string): Promise<ChatVerdictItem[]> {
  const results: ChatVerdictItem[] = [];
  const seenUrls = new Set<string>();

  // 1. Read local chats
  const localChats = getLocalChats();
  for (const chat of localChats) {
    const msgs = getLocalChatMessages(chat.id);
    for (const msg of msgs) {
      if (msg.payload?.groupedVerdicts) {
        for (const items of Object.values(msg.payload.groupedVerdicts)) {
          if (Array.isArray(items)) {
            for (const v of items) {
              if (v?.listing?.url && !seenUrls.has(v.listing.url)) {
                seenUrls.add(v.listing.url);
                results.push({
                  verdict: v,
                  chatId: chat.id,
                  chatTitle: chat.title,
                });
              }
            }
          }
        }
      }
    }
  }

  // 2. Read Firestore chats if user is signed in
  if (uid) {
    try {
      const chatsSnap = await getDocs(
        query(chatsCollection(uid), orderBy('updatedAt', 'desc'), limit(25)),
      );
      for (const cDoc of chatsSnap.docs) {
        const chatData = cDoc.data();
        const chatTitle = chatData.title || 'Untitled Verification';
        const msgsSnap = await getDocs(
          query(messagesCollection(uid, cDoc.id), orderBy('createdAt', 'desc'), limit(15)),
        );
        for (const mDoc of msgsSnap.docs) {
          const mData = mDoc.data();
          if (mData.payload?.groupedVerdicts) {
            for (const items of Object.values(mData.payload.groupedVerdicts)) {
              if (Array.isArray(items)) {
                for (const v of items as ProductVerdict[]) {
                  if (v?.listing?.url && !seenUrls.has(v.listing.url)) {
                    seenUrls.add(v.listing.url);
                    results.push({
                      verdict: v,
                      chatId: cDoc.id,
                      chatTitle,
                    });
                  }
                }
              }
            }
          }
        }
      }
    } catch (err) {
      console.warn('getChatVerdicts error:', err);
    }
  }

  return results;
}

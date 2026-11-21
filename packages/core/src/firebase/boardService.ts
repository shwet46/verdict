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
  getFirestoreDb,
} from './firestore';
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
          createdAt: d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date(),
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
          savedAt: d.savedAt instanceof Timestamp ? d.savedAt.toDate() : new Date(),
          checkedAt: d.checkedAt instanceof Timestamp ? d.checkedAt.toDate() : new Date(),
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

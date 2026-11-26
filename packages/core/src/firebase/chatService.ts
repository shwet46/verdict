import {
  addDoc,
  setDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  Timestamp,
  chatsCollection,
  chatDoc,
  messagesCollection,
  doc,
  getFirestoreDb,
} from './firestore';
import type { Chat, ChatMessage, Requirement } from '../types';

// ---- Local Storage Session Synchronization (Guest & Offline Support) ----

const LOCAL_CHATS_KEY = 'verdict_local_chats';

export function safeParseDate(val: any): Date {
  if (!val) return new Date();
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? new Date() : val;
  }
  // Firestore Timestamp instance (has toDate method)
  if (typeof val === 'object' && typeof val.toDate === 'function') {
    try {
      const d = val.toDate();
      if (d instanceof Date && !isNaN(d.getTime())) return d;
    } catch {}
  }
  // Serialized Firestore Timestamp object { seconds, nanoseconds } or { _seconds, _nanoseconds }
  if (typeof val === 'object') {
    const secs = val.seconds ?? val._seconds;
    if (typeof secs === 'number') {
      const nanos = val.nanoseconds ?? val._nanoseconds ?? 0;
      const d = new Date(secs * 1000 + Math.floor(nanos / 1000000));
      if (!isNaN(d.getTime())) return d;
    }
  }
  // String, number (epoch millis), or ISO string
  const parsed = new Date(val);
  if (!isNaN(parsed.getTime())) {
    return parsed;
  }
  return new Date();
}

export function getLocalChats(): Chat[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_CHATS_KEY);
    if (!raw) return [];
    const list = JSON.parse(raw);
    return list.map((c: any) => ({
      ...c,
      createdAt: safeParseDate(c.createdAt),
      updatedAt: safeParseDate(c.updatedAt),
    }));
  } catch {
    return [];
  }
}

export function saveLocalChat(chat: Chat): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalChats();
    const filtered = current.filter((c) => c.id !== chat.id);
    const updated = [
      {
        ...chat,
        updatedAt: new Date().toISOString(),
      },
      ...filtered,
    ].slice(0, 30);
    localStorage.setItem(LOCAL_CHATS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('verdict_chats_updated'));
  } catch (err) {
    console.warn('Failed to save local chat:', err);
  }
}

export function deleteLocalChat(chatId: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalChats();
    const updated = current.filter((c) => c.id !== chatId);
    localStorage.setItem(LOCAL_CHATS_KEY, JSON.stringify(updated));
    localStorage.removeItem(`verdict_local_msgs_${chatId}`);
    window.dispatchEvent(new CustomEvent('verdict_chats_updated'));
  } catch (err) {
    console.warn('Failed to delete local chat:', err);
  }
}

export function updateLocalChatTitle(chatId: string, title: string): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalChats();
    const updated = current.map((c) =>
      c.id === chatId
        ? {
            ...c,
            title,
            updatedAt: new Date(),
          }
        : c,
    );
    localStorage.setItem(LOCAL_CHATS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('verdict_chats_updated'));
  } catch (err) {
    console.warn('Failed to update local chat title:', err);
  }
}

export function getLocalChatMessages(chatId: string): ChatMessage[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`verdict_local_msgs_${chatId}`);
    if (!raw) return [];
    const msgs = JSON.parse(raw);
    return msgs.map((m: any) => ({
      ...m,
      createdAt: safeParseDate(m.createdAt),
    }));
  } catch {
    return [];
  }
}

export function saveLocalChatMessage(chatId: string, message: ChatMessage): void {
  if (typeof window === 'undefined') return;
  try {
    const current = getLocalChatMessages(chatId);
    const filtered = current.filter((m) => m.id !== message.id);
    const updated = [...filtered, message];
    localStorage.setItem(`verdict_local_msgs_${chatId}`, JSON.stringify(updated));

    // Update parent chat title & timestamp if it's the first message
    const chats = getLocalChats();
    const existing = chats.find((c) => c.id === chatId);
    if (existing) {
      if (message.role === 'user' && (!existing.title || existing.title === 'Product Verification' || existing.title === 'New verification')) {
        existing.title = message.content.slice(0, 42);
      }
      saveLocalChat(existing);
    } else if (message.role === 'user') {
      saveLocalChat({
        id: chatId,
        title: message.content.slice(0, 42) || 'Product Verification',
        requirements: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }
  } catch (err) {
    console.warn('Failed to save local message:', err);
  }
}

// Deeply sanitize objects and arrays so Firestore never rejects undefined values
export function removeUndefined<T>(obj: T): T {
  if (obj === null || obj === undefined) return obj;
  if (Array.isArray(obj)) {
    return obj
      .filter((v) => v !== undefined)
      .map(removeUndefined) as unknown as T;
  }
  if (typeof obj === 'object' && !(obj instanceof Date) && !(obj instanceof Timestamp)) {
    const cleaned: Record<string, any> = {};
    for (const [key, value] of Object.entries(obj)) {
      if (value !== undefined) {
        cleaned[key] = removeUndefined(value);
      }
    }
    return cleaned as T;
  }
  return obj;
}

// ---- Firestore Realtime Backend ----

export async function createChat(
  uid: string,
  title: string = 'New verification',
  requirements: Requirement[] = [],
  customId?: string,
): Promise<string> {
  const cleanReqs = (requirements || []).map((r) => ({
    id: r.id || '',
    label: r.label || '',
    value: r.value || '',
    category: r.category || 'general',
  }));

  const chatData = removeUndefined({
    title: title || 'New verification',
    requirements: cleanReqs,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (customId) {
    const ref = chatDoc(uid, customId);
    await setDoc(ref, chatData, { merge: true });
    return customId;
  }

  const col = chatsCollection(uid);
  const docRef = await addDoc(col, chatData);
  return docRef.id;
}

export async function ensureChatExists(
  uid: string,
  chatId: string,
  title: string = 'Product Verification',
  requirements: Requirement[] = [],
): Promise<void> {
  if (!uid || !chatId || chatId.startsWith('demo-')) return;
  const ref = chatDoc(uid, chatId);
  const cleanReqs = (requirements || []).map((r) => ({
    id: r.id || '',
    label: r.label || '',
    value: r.value || '',
    category: r.category || 'general',
  }));
  await setDoc(
    ref,
    removeUndefined({
      id: chatId,
      title: title || 'Product Verification',
      requirements: cleanReqs,
      updatedAt: serverTimestamp(),
      createdAt: serverTimestamp(),
    }),
    { merge: true },
  );
}

export async function updateChat(
  uid: string,
  chatId: string,
  updates: Partial<Pick<Chat, 'title' | 'requirements'>>,
): Promise<void> {
  const ref = chatDoc(uid, chatId);
  await setDoc(
    ref,
    removeUndefined({
      ...updates,
      updatedAt: serverTimestamp(),
    }),
    { merge: true },
  );
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('verdict_chats_updated'));
  }
}

export async function deleteChat(uid: string, chatId: string): Promise<void> {
  // Delete all messages inside chat subcollection
  const msgsRef = messagesCollection(uid, chatId);
  const msgsSnap = await getDocs(msgsRef);
  const deletePromises = msgsSnap.docs.map((d) => deleteDoc(d.ref));
  await Promise.all(deletePromises);

  // Delete chat doc
  const ref = chatDoc(uid, chatId);
  await deleteDoc(ref);
}

export function subscribeRecentChats(
  uid: string,
  callback: (chats: Chat[]) => void,
  maxCount: number = 30,
): () => void {
  const mapDocToChat = (docSnap: any): Chat => {
    const d = docSnap.data();
    return {
      id: docSnap.id,
      title: d.title || 'Untitled',
      requirements: d.requirements || [],
      createdAt: safeParseDate(d.createdAt),
      updatedAt: safeParseDate(d.updatedAt || d.createdAt),
    };
  };

  const q = query(
    chatsCollection(uid),
    orderBy('updatedAt', 'desc'),
    limit(maxCount),
  );

  return onSnapshot(
    q,
    (snap) => {
      const chats: Chat[] = snap.docs.map(mapDocToChat);
      callback(chats);
    },
    (err) => {
      console.warn('subscribeRecentChats ordered listener error, falling back to unordered query:', err);
      // Fallback in case orderBy is waiting for index or missing fields
      try {
        const fallbackQ = query(chatsCollection(uid), limit(maxCount));
        onSnapshot(fallbackQ, (fallbackSnap) => {
          const fallbackChats = fallbackSnap.docs
            .map(mapDocToChat)
            .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime());
          callback(fallbackChats);
        });
      } catch (fallbackErr) {
        console.warn('subscribeRecentChats fallback error:', fallbackErr);
      }
    },
  );
}

export async function addChatMessage(
  uid: string,
  chatId: string,
  message: Omit<ChatMessage, 'id' | 'createdAt'> & { id?: string },
): Promise<string> {
  const col = messagesCollection(uid, chatId);
  const cleanedMessage = removeUndefined({
    role: message.role,
    type: message.type || 'text',
    content: message.content || '',
    ...(message.payload !== undefined ? { payload: message.payload } : {}),
    ...(message.inferenceSource !== undefined ? { inferenceSource: message.inferenceSource } : {}),
    ...(message.groundingMeta !== undefined ? { groundingMeta: message.groundingMeta } : {}),
    ...(message.imageUrls !== undefined ? { imageUrls: message.imageUrls } : {}),
    createdAt: serverTimestamp(),
  });

  let docId: string;
  if (message.id) {
    const ref = doc(col, message.id);
    await setDoc(ref, cleanedMessage, { merge: true });
    docId = message.id;
  } else {
    const docRef = await addDoc(col, cleanedMessage);
    docId = docRef.id;
  }

  // Touch chat updatedAt and update title if initial message
  const chatRef = chatDoc(uid, chatId);
  const touchData: Record<string, any> = {
    updatedAt: serverTimestamp(),
  };
  if (message.role === 'user' && message.content) {
    touchData.lastPrompt = message.content.slice(0, 100);
  }

  await setDoc(chatRef, touchData, { merge: true });

  return docId;
}

export async function syncLocalChatsToFirestore(uid: string): Promise<void> {
  if (!uid) return;
  const local = getLocalChats();
  if (!local || local.length === 0) return;

  for (const chat of local) {
    if (chat.id.startsWith('demo-')) continue;
    try {
      await ensureChatExists(uid, chat.id, chat.title, chat.requirements);
      const msgs = getLocalChatMessages(chat.id);
      if (msgs.length === 0) continue;

      // Skip messages already synced to Firestore (matching id or legacy role/type/content)
      const existingSnap = await getDocs(messagesCollection(uid, chat.id));
      const existingIds = new Set(existingSnap.docs.map((d) => d.id));
      const existingSignatures = new Set(
        existingSnap.docs.map((d) => {
          const data = d.data();
          return `${data.role || ''}::${data.type || 'text'}::${data.content || ''}`;
        }),
      );

      for (const msg of msgs) {
        const sig = `${msg.role}::${msg.type || 'text'}::${msg.content || ''}`;
        if (existingIds.has(msg.id) || existingSignatures.has(sig)) {
          continue;
        }
        await addChatMessage(uid, chat.id, {
          id: msg.id,
          role: msg.role,
          type: msg.type,
          content: msg.content,
          payload: msg.payload,
          inferenceSource: msg.inferenceSource,
          groundingMeta: msg.groundingMeta,
          imageUrls: msg.imageUrls,
        });
      }
    } catch (err) {
      console.warn(`Sync error for chat ${chat.id}:`, err);
    }
  }
}

export function subscribeChatMessages(
  uid: string,
  chatId: string,
  callback: (messages: ChatMessage[]) => void,
): () => void {
  const q = query(messagesCollection(uid, chatId), orderBy('createdAt', 'asc'));

  return onSnapshot(
    q,
    (snap) => {
      const messages: ChatMessage[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          role: d.role,
          type: d.type || 'text',
          content: d.content || '',
          payload: d.payload,
          inferenceSource: d.inferenceSource,
          groundingMeta: d.groundingMeta,
          imageUrls: d.imageUrls,
          createdAt: safeParseDate(d.createdAt),
        };
      });
      callback(messages);
    },
    (err) => {
      console.warn('subscribeChatMessages listener error:', err);
    },
  );
}

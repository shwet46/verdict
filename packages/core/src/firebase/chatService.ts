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

export async function createChat(
  uid: string,
  title: string = 'New verification',
  requirements: Requirement[] = [],
): Promise<string> {
  const col = chatsCollection(uid);
  const docRef = await addDoc(col, {
    title,
    requirements,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function updateChat(
  uid: string,
  chatId: string,
  updates: Partial<Pick<Chat, 'title' | 'requirements'>>,
): Promise<void> {
  const ref = chatDoc(uid, chatId);
  await updateDoc(ref, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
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
  maxCount: number = 20,
): () => void {
  const q = query(
    chatsCollection(uid),
    orderBy('updatedAt', 'desc'),
    limit(maxCount),
  );

  return onSnapshot(
    q,
    (snap) => {
      const chats: Chat[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          title: d.title || 'Untitled',
          requirements: d.requirements || [],
          createdAt: d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date(),
          updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt.toDate() : new Date(),
        };
      });
      callback(chats);
    },
    (err) => {
      console.warn('subscribeRecentChats listener error:', err);
    },
  );
}

export async function addChatMessage(
  uid: string,
  chatId: string,
  message: Omit<ChatMessage, 'id' | 'createdAt'>,
): Promise<string> {
  const col = messagesCollection(uid, chatId);
  const docRef = await addDoc(col, {
    ...message,
    createdAt: serverTimestamp(),
  });

  // Touch chat updatedAt
  const chatRef = chatDoc(uid, chatId);
  await updateDoc(chatRef, {
    updatedAt: serverTimestamp(),
  });

  return docRef.id;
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
          createdAt: d.createdAt instanceof Timestamp ? d.createdAt.toDate() : new Date(),
        };
      });
      callback(messages);
    },
    (err) => {
      console.warn('subscribeChatMessages listener error:', err);
    },
  );
}

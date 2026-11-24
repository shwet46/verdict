import {
  getFirestore,
  collection,
  doc,
  addDoc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  onSnapshot,
  type Firestore,
  type DocumentReference,
  type CollectionReference,
  type QueryConstraint,
  Timestamp,
} from 'firebase/firestore';
import { getFirebaseApp } from './app';

let db: Firestore;

const getDbId = (): string => {
  if (typeof import.meta !== 'undefined' && import.meta.env?.VITE_FIREBASE_FIRESTORE_DATABASE_ID) {
    return import.meta.env.VITE_FIREBASE_FIRESTORE_DATABASE_ID;
  }
  const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  return proc?.env?.VITE_FIREBASE_FIRESTORE_DATABASE_ID || proc?.env?.FIRESTORE_DATABASE_ID || 'verdict';
};

export const FIRESTORE_DATABASE_ID = getDbId();

export function getFirestoreDb(): Firestore {
  if (!db) {
    db = getFirestore(getFirebaseApp(), FIRESTORE_DATABASE_ID);
  }
  return db;
}

// Collection helpers
export function usersCollection() {
  return collection(getFirestoreDb(), 'users');
}

export function userDoc(uid: string) {
  return doc(getFirestoreDb(), 'users', uid);
}

export function chatsCollection(uid: string) {
  return collection(getFirestoreDb(), 'users', uid, 'chats');
}

export function chatDoc(uid: string, chatId: string) {
  return doc(getFirestoreDb(), 'users', uid, 'chats', chatId);
}

export function messagesCollection(uid: string, chatId: string) {
  return collection(getFirestoreDb(), 'users', uid, 'chats', chatId, 'messages');
}

export function boardsCollection(uid: string) {
  return collection(getFirestoreDb(), 'users', uid, 'boards');
}

export function boardDoc(uid: string, boardId: string) {
  return doc(getFirestoreDb(), 'users', uid, 'boards', boardId);
}

export function boardItemsCollection(uid: string, boardId: string) {
  return collection(getFirestoreDb(), 'users', uid, 'boards', boardId, 'items');
}

export function watchlistCollection(uid: string) {
  return collection(getFirestoreDb(), 'users', uid, 'watchlist');
}

export function trendingDoc(weekId: string) {
  return doc(getFirestoreDb(), 'trending', weekId);
}

export function trendingCategoriesCollection(weekId: string) {
  return collection(getFirestoreDb(), 'trending', weekId, 'categories');
}

export {
  collection, doc, addDoc, setDoc, getDoc, getDocs, updateDoc, deleteDoc,
  query, where, orderBy, limit, serverTimestamp, onSnapshot, Timestamp,
  type DocumentReference, type CollectionReference, type QueryConstraint,
};

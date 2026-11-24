import type { FirebaseOptions } from 'firebase/app';

const getEnv = (metaVal: string | undefined, nodeKey: string, fallback: string): string => {
  if (metaVal) return metaVal;
  const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  if (proc?.env && proc.env[nodeKey]) {
    return proc.env[nodeKey];
  }
  return fallback;
};

export const firebaseConfig: FirebaseOptions = {
  apiKey: getEnv(
    import.meta.env?.VITE_FIREBASE_API_KEY,
    'VITE_FIREBASE_API_KEY',
    'AIzaSyC3OIfP0pMUnO2Tbabppb4zoySheWb9R14',
  ),
  authDomain: getEnv(
    import.meta.env?.VITE_FIREBASE_AUTH_DOMAIN,
    'VITE_FIREBASE_AUTH_DOMAIN',
    'verdict-sb.firebaseapp.com',
  ),
  projectId: getEnv(
    import.meta.env?.VITE_FIREBASE_PROJECT_ID,
    'VITE_FIREBASE_PROJECT_ID',
    'verdict-sb',
  ),
  storageBucket: getEnv(
    import.meta.env?.VITE_FIREBASE_STORAGE_BUCKET,
    'VITE_FIREBASE_STORAGE_BUCKET',
    'verdict-sb.firebasestorage.app',
  ),
  messagingSenderId: getEnv(
    import.meta.env?.VITE_FIREBASE_MESSAGING_SENDER_ID,
    'VITE_FIREBASE_MESSAGING_SENDER_ID',
    '1065236552451',
  ),
  appId: getEnv(
    import.meta.env?.VITE_FIREBASE_APP_ID,
    'VITE_FIREBASE_APP_ID',
    '1:1065236552451:web:bde09b1e93f7d3a2d66736',
  ),
  measurementId: getEnv(
    import.meta.env?.VITE_FIREBASE_MEASUREMENT_ID,
    'VITE_FIREBASE_MEASUREMENT_ID',
    'G-RHCDVQ6S8T',
  ),
};

import type { FirebaseOptions } from 'firebase/app';

export const firebaseConfig: FirebaseOptions = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || 'AIzaSyDemoKeyVerdictAppCheck123456789',
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || 'verdict-app.firebaseapp.com',
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || 'verdict-app',
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || 'verdict-app.appspot.com',
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || '123456789012',
  appId: import.meta.env.VITE_FIREBASE_APP_ID || '1:123456789012:web:abcdef123456',
};

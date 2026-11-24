import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  CustomProvider,
  type AppCheck,
} from 'firebase/app-check';
import { getFirebaseApp } from './app';
import { firebaseConfig } from './config';

let appCheck: AppCheck | null = null;

function readDebugToken(): string | undefined {
  const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  return (
    (typeof import.meta !== 'undefined' ? import.meta.env?.VITE_APPCHECK_DEBUG_TOKEN : undefined) ||
    proc?.env?.VITE_APPCHECK_DEBUG_TOKEN ||
    proc?.env?.APP_CHECK_DEBUG_TOKEN ||
    undefined
  );
}

export function initAppCheck(): AppCheck | null {
  if (appCheck) return appCheck;

  try {
    const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
    const siteKey =
      (typeof import.meta !== 'undefined' ? import.meta.env?.VITE_RECAPTCHA_SITE_KEY : undefined) ||
      proc?.env?.VITE_RECAPTCHA_SITE_KEY;
    const debugToken = readDebugToken();
    const isDev = Boolean(
      (typeof import.meta !== 'undefined' && import.meta.env?.DEV) ||
      proc?.env?.NODE_ENV === 'development' ||
      proc?.env?.NODE_ENV === 'test',
    );

    // In Node.js or headless test environments without DOM, exchange configured debug token via CustomProvider
    if (typeof document === 'undefined') {
      if (!debugToken || !firebaseConfig.messagingSenderId || !firebaseConfig.appId || !firebaseConfig.apiKey) {
        return null;
      }

      let cachedToken: { token: string; expireTimeMillis: number } | null = null;
      appCheck = initializeAppCheck(getFirebaseApp(), {
        provider: new CustomProvider({
          getToken: async () => {
            if (cachedToken && Date.now() < cachedToken.expireTimeMillis - 60_000) {
              return cachedToken;
            }
            const endpoint = `https://firebaseappcheck.googleapis.com/v1/projects/${firebaseConfig.messagingSenderId}/apps/${firebaseConfig.appId}:exchangeDebugToken?key=${firebaseConfig.apiKey}`;
            const res = await fetch(endpoint, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ debugToken }),
            });
            if (!res.ok) {
              const errText = await res.text();
              throw new Error(`App Check debug token exchange failed (${res.status}): ${errText}`);
            }
            const data = (await res.json()) as { token: string; ttl?: string };
            const ttlSeconds = parseInt((data.ttl || '3600s').replace('s', ''), 10) || 3600;
            cachedToken = {
              token: data.token,
              expireTimeMillis: Date.now() + ttlSeconds * 1000,
            };
            return cachedToken;
          },
        }),
        isTokenAutoRefreshEnabled: false,
      });
      return appCheck;
    }

    // Browser: configure debug token in dev (env token or auto-generate `true`)
    if (typeof globalThis !== 'undefined') {
      if (debugToken) {
        (globalThis as any).FIREBASE_APPCHECK_DEBUG_TOKEN = debugToken;
      } else if (isDev) {
        (globalThis as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
      }
    }

    // If no real reCAPTCHA key in production and no debug token, skip to avoid breaking un-configured prod builds
    if (!siteKey && !debugToken && !isDev) {
      console.warn('App Check skipped: No VITE_RECAPTCHA_SITE_KEY configured.');
      return null;
    }

    appCheck = initializeAppCheck(getFirebaseApp(), {
      provider: new ReCaptchaV3Provider(siteKey || '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI'),
      isTokenAutoRefreshEnabled: true,
    });

    return appCheck;
  } catch (err) {
    console.warn('App Check initialization bypassed:', err);
    return null;
  }
}

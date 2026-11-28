import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  ReCaptchaEnterpriseProvider,
  CustomProvider,
  type AppCheck,
} from 'firebase/app-check';
import { getFirebaseApp } from './app';
import { firebaseConfig } from './config';

let appCheck: AppCheck | null = null;

function readEnv(key: string): string | undefined {
  const metaEnv = typeof import.meta !== 'undefined' ? (import.meta as any).env : undefined;
  const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  const runtimeEnv = typeof globalThis !== 'undefined' ? (globalThis as any).__VERDICT_ENV__ : undefined;
  return metaEnv?.[key] || runtimeEnv?.[key] || proc?.env?.[key] || undefined;
}

function readDebugToken(): string | undefined {
  return (
    readEnv('VITE_APPCHECK_DEBUG_TOKEN') ||
    readEnv('APP_CHECK_DEBUG_TOKEN') ||
    undefined
  );
}

/**
 * Exchanges a Firebase App Check debug token directly via the Firebase App Check REST API.
 * Avoids loading reCAPTCHA v3 scripts or triggering automated bot challenges when a debug token is used.
 */
function createDebugTokenProvider(debugToken: string): CustomProvider {
  let cachedToken: { token: string; expireTimeMillis: number } | null = null;
  return new CustomProvider({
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
  });
}

export function initAppCheck(): AppCheck | null {
  if (appCheck) return appCheck;

  try {
    const enterpriseSiteKey = readEnv('VITE_RECAPTCHA_ENTERPRISE_SITE_KEY')?.trim();
    const v3SiteKey = readEnv('VITE_RECAPTCHA_SITE_KEY')?.trim();
    const providerMode = readEnv('VITE_RECAPTCHA_PROVIDER')?.trim().toLowerCase();
    const siteKey = enterpriseSiteKey || v3SiteKey;
    const useEnterprise = Boolean(enterpriseSiteKey || providerMode === 'enterprise');
    const debugToken = readDebugToken()?.trim();
    const hasRealDebugToken = Boolean(debugToken && debugToken !== 'true' && debugToken !== 'false');

    // Never fall back to Google's dummy test reCAPTCHA key (6LeIx...) — it triggers bot checks / 401 errors.
    // Prefer direct debug token exchange whenever a registered debug UUID is configured without a real reCAPTCHA key.
    if (hasRealDebugToken && (!siteKey || typeof document === 'undefined')) {
      if (!firebaseConfig.messagingSenderId || !firebaseConfig.appId || !firebaseConfig.apiKey) {
        return null;
      }
      appCheck = initializeAppCheck(getFirebaseApp(), {
        provider: createDebugTokenProvider(debugToken!),
        isTokenAutoRefreshEnabled: typeof document !== 'undefined',
      });
      return appCheck;
    }

    if (typeof document === 'undefined') {
      return null;
    }

    const isDev = Boolean(
      (typeof import.meta !== 'undefined' && import.meta.env?.DEV) ||
      readEnv('NODE_ENV') === 'development' ||
      readEnv('NODE_ENV') === 'test',
    );

    if (siteKey) {
      if (isDev && debugToken) {
        (globalThis as any).FIREBASE_APPCHECK_DEBUG_TOKEN =
          debugToken === 'true' ? true : debugToken;
      }
      appCheck = initializeAppCheck(getFirebaseApp(), {
        provider: useEnterprise
          ? new ReCaptchaEnterpriseProvider(siteKey)
          : new ReCaptchaV3Provider(siteKey),
        isTokenAutoRefreshEnabled: true,
      });
      return appCheck;
    }

    // Without a real VITE_RECAPTCHA_SITE_KEY or UUID debug token, skip App Check instead of loading dummy reCAPTCHA.
    if (isDev && debugToken === 'true') {
      (globalThis as any).FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    }
    return null;
  } catch (err) {
    console.warn('App Check initialization bypassed:', err);
    return null;
  }
}

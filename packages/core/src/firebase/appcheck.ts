import {
  initializeAppCheck,
  ReCaptchaV3Provider,
  type AppCheck,
} from 'firebase/app-check';
import { getFirebaseApp } from './app';

let appCheck: AppCheck;

export function initAppCheck(): AppCheck {
  if (appCheck) return appCheck;

  // Set debug token for local development
  if (import.meta.env.DEV) {
    (self as any).FIREBASE_APPCHECK_DEBUG_TOKEN =
      import.meta.env.VITE_APPCHECK_DEBUG_TOKEN || true;
  }

  const siteKey = import.meta.env.VITE_RECAPTCHA_SITE_KEY;
  
  appCheck = initializeAppCheck(getFirebaseApp(), {
    provider: new ReCaptchaV3Provider(siteKey || 'placeholder-site-key'),
    isTokenAutoRefreshEnabled: true,
  });

  return appCheck;
}

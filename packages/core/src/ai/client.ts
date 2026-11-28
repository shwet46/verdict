import {
  getAI,
  getGenerativeModel,
  AgentPlatformBackend,
  GoogleAIBackend,
  InferenceMode,
  type GenerativeModel,
  type AI,
} from 'firebase/ai';
import { getFirebaseApp } from '../firebase/app';
import { initAppCheck } from '../firebase/appcheck';
import { getConfigValue } from '../firebase/remoteconfig';
import type { InferenceSourceType } from '../types';

let aiInstance: AI;

export function getAIInstance(): AI {
  if (!aiInstance) {
    const appCheck = initAppCheck();
    const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
    const location =
      (typeof import.meta !== 'undefined' ? import.meta.env?.VITE_GOOGLE_CLOUD_LOCATION : undefined) ||
      proc?.env?.GOOGLE_CLOUD_LOCATION ||
      'global';
    const backendType =
      (typeof import.meta !== 'undefined' ? import.meta.env?.VITE_AI_BACKEND : undefined) ||
      proc?.env?.AI_BACKEND ||
      'agent_platform';

    aiInstance = getAI(getFirebaseApp(), {
      backend:
        backendType === 'google_ai'
          ? new GoogleAIBackend()
          : new AgentPlatformBackend(location),
      useLimitedUseAppCheckTokens: Boolean(appCheck),
    });
  }
  return aiInstance;
}

let cloudAIBlocked = false;

export function isCloudAIBlocked(): boolean {
  return cloudAIBlocked;
}

export function setCloudAIBlocked(blocked: boolean): void {
  cloudAIBlocked = blocked;
}

export function getCloudModelName(): string {
  const proc = typeof globalThis !== 'undefined' ? (globalThis as any).process : undefined;
  return (
    proc?.env?.AI_CLOUD_MODEL ||
    getConfigValue('ai_cloud_model') ||
    'gemini-3.8-flash'
  );
}

/**
 * Checks whether Chrome's built-in Prompt API (Gemini Nano) is exposed in the current runtime.
 * Prevents burning 15s timeouts on PREFER_ON_DEVICE when running in Node or non-Nano browsers.
 */
export function hasBrowserOnDeviceAI(): boolean {
  if (typeof globalThis === 'undefined') return false;
  const g = globalThis as any;
  if (g.LanguageModel && typeof g.LanguageModel.create === 'function') return true;
  if (typeof window !== 'undefined') {
    const w = window as any;
    if (w.ai?.languageModel) return true;
  }
  return false;
}

export type VerdictInferenceMode =
  | 'PREFER_ON_DEVICE'
  | 'ONLY_ON_DEVICE'
  | 'PREFER_IN_CLOUD'
  | 'ONLY_IN_CLOUD';

const INFERENCE_MODE_MAP: Record<
  VerdictInferenceMode,
  (typeof InferenceMode)[keyof typeof InferenceMode]
> = {
  PREFER_ON_DEVICE: InferenceMode.PREFER_ON_DEVICE,
  ONLY_ON_DEVICE: InferenceMode.ONLY_ON_DEVICE,
  PREFER_IN_CLOUD: InferenceMode.PREFER_IN_CLOUD,
  ONLY_IN_CLOUD: InferenceMode.ONLY_IN_CLOUD,
};

export interface CreateModelOptions {
  responseMimeType?: string;
  responseSchema?: unknown;
  tools?: unknown[];
  systemInstruction?: string;
  onDeviceParams?: Record<string, unknown>;
  inCloudParams?: Record<string, unknown>;
}

export function createModel(
  mode: VerdictInferenceMode,
  options?: CreateModelOptions,
): GenerativeModel {
  const ai = getAIInstance();
  const cloudModel = getCloudModelName();

  const inCloud: Record<string, unknown> = {
    model: cloudModel,
    ...(options?.inCloudParams || {}),
  };
  if (options?.systemInstruction) inCloud.systemInstruction = options.systemInstruction;
  if (options?.tools) inCloud.tools = options.tools;
  inCloud.generationConfig = {
    thinkingConfig: { thinkingLevel: 'LOW' },
    ...((options?.inCloudParams?.generationConfig as Record<string, unknown>) || {}),
    ...(options?.responseMimeType ? { responseMimeType: options.responseMimeType } : {}),
    ...(options?.responseSchema ? { responseSchema: options.responseSchema } : {}),
  };

  const onDevice: Record<string, unknown> = {
    ...(options?.onDeviceParams || {}),
  };
  if (options?.systemInstruction && !onDevice.systemInstruction) {
    onDevice.systemInstruction = options.systemInstruction;
  }

  return getGenerativeModel(ai, {
    mode: INFERENCE_MODE_MAP[mode],
    inCloudParams: inCloud,
    onDeviceParams: onDevice,
  } as any);
}

export function getInferenceSource(response: any): InferenceSourceType {
  return (response?.inferenceSource as InferenceSourceType) || 'IN_CLOUD';
}

export function formatAIError(err: unknown): {
  code: string;
  userMessage: string;
  setupHint: string;
} {
  const msg = err instanceof Error ? err.message : String(err || 'Unknown AI error');
  const lower = msg.toLowerCase();

  if (lower.includes('429') || lower.includes('prepayment credits') || lower.includes('resource_exhausted') || lower.includes('quota')) {
    return {
      code: 'AI_QUOTA_OR_BILLING',
      userMessage: 'Gemini AI Studio quota/prepayment credits are exhausted for this Firebase project.',
      setupHint: 'Open https://ai.studio/projects for project verdict-sb to check free tier/billing credits and retry.',
    };
  }

  if (lower.includes('401') || lower.includes('app check') || lower.includes('unauthenticated')) {
    return {
      code: 'APP_CHECK_INVALID',
      userMessage: `Firebase App Check rejected the AI request. (${msg})`,
      setupHint: 'Set VITE_RECAPTCHA_SITE_KEY (reCAPTCHA v3) or register your App Check debug token in Firebase Console -> App Check -> Apps.',
    };
  }

  if (lower.includes('403') || lower.includes('permission_denied') || lower.includes('not been used in project') || lower.includes('api has not been used')) {
    return {
      code: 'AI_SERVICE_DISABLED',
      userMessage: 'Firebase AI Logic / Gemini Developer API is not enabled on project verdict-sb.',
      setupHint: 'Run `npx -y firebase-tools@latest init ailogic` in the project directory to provision the Gemini Developer API.',
    };
  }

  if (lower.includes('timeout') || lower.includes('timed out')) {
    return {
      code: 'AI_TIMEOUT',
      userMessage: msg,
      setupHint: 'Retry the request or switch routing to Cloud if on-device Nano is busy/downloading.',
    };
  }

  return {
    code: 'AI_ERROR',
    userMessage: msg,
    setupHint: 'Verify Firebase AI Logic is provisioned and App Check / network access is working.',
  };
}

export { InferenceMode };

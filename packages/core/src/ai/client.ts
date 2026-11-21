import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  type GenerativeModel,
  type AI,
} from 'firebase/ai';
import { getFirebaseApp } from '../firebase/app';
import { getConfigValue } from '../firebase/remoteconfig';
import type { InferenceSourceType } from '../types';

let aiInstance: AI;

export function getAIInstance(): AI {
  if (!aiInstance) {
    aiInstance = getAI(getFirebaseApp(), {
      backend: new GoogleAIBackend(),
      useLimitedUseAppCheckTokens: true,
    });
  }
  return aiInstance;
}

export type VerdictInferenceMode =
  | 'PREFER_ON_DEVICE'
  | 'ONLY_ON_DEVICE'
  | 'PREFER_IN_CLOUD'
  | 'ONLY_IN_CLOUD';

const INFERENCE_MODE_MAP: Record<VerdictInferenceMode, typeof InferenceMode[keyof typeof InferenceMode]> = {
  PREFER_ON_DEVICE: InferenceMode.PREFER_ON_DEVICE,
  ONLY_ON_DEVICE: InferenceMode.ONLY_ON_DEVICE,
  PREFER_IN_CLOUD: InferenceMode.PREFER_IN_CLOUD,
  ONLY_IN_CLOUD: InferenceMode.ONLY_IN_CLOUD,
};

export function createModel(
  mode: VerdictInferenceMode,
  options?: {
    responseMimeType?: string;
    responseSchema?: unknown;
    tools?: unknown[];
    systemInstruction?: string;
    onDeviceParams?: Record<string, unknown>;
    inCloudParams?: Record<string, unknown>;
  },
): GenerativeModel {
  const ai = getAIInstance();
  const cloudModel = getConfigValue('ai_cloud_model') || 'gemini-3.8-flash';

  const modelConfig: Record<string, unknown> = {
    model: cloudModel,
    mode: INFERENCE_MODE_MAP[mode],
  };

  if (options?.systemInstruction) {
    modelConfig.systemInstruction = options.systemInstruction;
  }

  if (options?.tools) {
    modelConfig.tools = options.tools;
  }

  // Configure structured output for cloud
  if (options?.responseMimeType || options?.responseSchema) {
    const generationConfig: Record<string, unknown> = {};
    if (options.responseMimeType) {
      generationConfig.responseMimeType = options.responseMimeType;
    }
    if (options.responseSchema) {
      generationConfig.responseSchema = options.responseSchema;
    }
    modelConfig.generationConfig = generationConfig;
  }

  // On-device params (for hybrid structured output)
  if (options?.onDeviceParams) {
    modelConfig.onDeviceParams = options.onDeviceParams;
  }

  // In-cloud params
  if (options?.inCloudParams) {
    modelConfig.inCloudParams = options.inCloudParams;
  }

  return getGenerativeModel(ai, modelConfig as any);
}

export function getInferenceSource(response: any): InferenceSourceType {
  return (response?.inferenceSource as InferenceSourceType) || 'IN_CLOUD';
}

export { InferenceMode };

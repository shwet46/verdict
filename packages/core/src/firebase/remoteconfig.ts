import {
  getRemoteConfig,
  fetchAndActivate,
  getValue,
  type RemoteConfig,
} from 'firebase/remote-config';
import { getFirebaseApp } from './app';

const DEFAULT_CONFIG: Record<string, string> = {
  ai_cloud_model: 'gemini-3.8-flash',
  ai_token_threshold: '1000',
  force_cloud_for_images: 'true',
  enable_search_grounding: 'true',
  board_item_limit_on_device: '10',
  trending_categories: JSON.stringify([
    'Jewelry & Accessories',
    'Sneakers & Footwear',
    'Skincare & Beauty',
    'Tech & Gadgets',
    'Home & Furniture',
    'Apparel',
    'Fitness',
  ]),
};

let rc: RemoteConfig | null = null;

export function getRC(): RemoteConfig | null {
  if (!rc) {
    try {
      rc = getRemoteConfig(getFirebaseApp());
      rc.settings.minimumFetchIntervalMillis = import.meta.env.DEV ? 0 : 3600000;
      rc.defaultConfig = DEFAULT_CONFIG;
    } catch {
      // In SSR or headless test environments without full browser APIs
      return null;
    }
  }
  return rc;
}

export async function initRemoteConfig(): Promise<void> {
  const config = getRC();
  if (!config) return;
  try {
    await fetchAndActivate(config);
  } catch (e) {
    console.warn('Remote Config fetch failed, using defaults:', e);
  }
}

export function getConfigValue(key: string): string {
  try {
    const config = getRC();
    if (config) {
      const val = getValue(config, key).asString();
      if (val) return val;
    }
  } catch {
    // Fall back to default
  }
  return DEFAULT_CONFIG[key] || '';
}

export function getConfigNumber(key: string): number {
  try {
    const config = getRC();
    if (config) {
      const val = getValue(config, key).asNumber();
      if (!isNaN(val) && val !== 0) return val;
    }
  } catch {
    // Fall back to default
  }
  return Number(DEFAULT_CONFIG[key] || 0);
}

export function getConfigBoolean(key: string): boolean {
  try {
    const config = getRC();
    if (config) {
      return getValue(config, key).asBoolean();
    }
  } catch {
    // Fall back to default
  }
  return DEFAULT_CONFIG[key] === 'true';
}

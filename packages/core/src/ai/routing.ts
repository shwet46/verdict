import { getConfigBoolean, getConfigNumber } from '../firebase/remoteconfig';
import type { RoutingPreference } from '../types';
import type { VerdictInferenceMode } from './client';

export type AITask =
  | 'parseRequest'
  | 'askClarification'
  | 'discoverProducts'
  | 'extractPageProduct'
  | 'claimCheck'
  | 'summarizeReviews'
  | 'trustScore'
  | 'rankAndVerdict'
  | 'refine'
  | 'boardQA';

// Default routing: maps tasks to their preferred inference mode
const DEFAULT_TASK_ROUTING: Record<AITask, VerdictInferenceMode> = {
  parseRequest: 'PREFER_ON_DEVICE',
  askClarification: 'PREFER_ON_DEVICE',
  discoverProducts: 'ONLY_IN_CLOUD', // needs Google Search grounding
  extractPageProduct: 'PREFER_ON_DEVICE',
  claimCheck: 'PREFER_ON_DEVICE',
  summarizeReviews: 'PREFER_ON_DEVICE',
  trustScore: 'PREFER_ON_DEVICE',
  rankAndVerdict: 'PREFER_ON_DEVICE',
  refine: 'PREFER_ON_DEVICE',
  boardQA: 'PREFER_ON_DEVICE',
};

export interface RoutingDecision {
  mode: VerdictInferenceMode;
  reason: string;
}

export function resolveInferenceMode(
  task: AITask,
  userPref: RoutingPreference = 'auto',
  context?: {
    hasImage?: boolean;
    boardItemCount?: number;
    estimatedTokens?: number;
  },
): RoutingDecision {
  // User override
  if (userPref === 'on-device') {
    return { mode: 'ONLY_ON_DEVICE', reason: 'User preference: on-device only' };
  }
  if (userPref === 'cloud') {
    return { mode: 'ONLY_IN_CLOUD', reason: 'User preference: cloud only' };
  }

  // Task-specific cloud requirements
  if (task === 'discoverProducts') {
    return { mode: 'ONLY_IN_CLOUD', reason: 'Google Search grounding required' };
  }

  // Remote Config overrides
  const forceCloudForImages = getConfigBoolean('force_cloud_for_images');
  if (context?.hasImage && forceCloudForImages) {
    return { mode: 'ONLY_IN_CLOUD', reason: 'Image analysis forced to cloud via Remote Config' };
  }

  // Board Q&A: on-device for small boards, cloud for large
  if (task === 'boardQA' && context?.boardItemCount) {
    const boardLimit = getConfigNumber('board_item_limit_on_device');
    if (context.boardItemCount > boardLimit) {
      return { mode: 'ONLY_IN_CLOUD', reason: `Board has ${context.boardItemCount} items (limit: ${boardLimit})` };
    }
  }

  // Token threshold
  const tokenThreshold = getConfigNumber('ai_token_threshold');
  if (context?.estimatedTokens && context.estimatedTokens > tokenThreshold) {
    return { mode: 'PREFER_IN_CLOUD', reason: `Estimated tokens (${context.estimatedTokens}) exceed threshold (${tokenThreshold})` };
  }

  // Default routing
  const defaultMode = DEFAULT_TASK_ROUTING[task];
  return { mode: defaultMode, reason: `Default routing for ${task}` };
}

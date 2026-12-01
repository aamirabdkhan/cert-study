import type { SrsState } from './schedule.ts';

export function mergeStates(
  local: Record<string, SrsState>,
  remote: Record<string, SrsState>,
): Record<string, SrsState> {
  const merged: Record<string, SrsState> = { ...local };
  for (const [cardId, remoteState] of Object.entries(remote)) {
    const localState = local[cardId];
    if (!localState || remoteState.lastReviewed >= localState.lastReviewed) merged[cardId] = remoteState;
  }
  return merged;
}

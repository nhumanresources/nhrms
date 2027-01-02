export const DEMO_STEP_MS = 800;
export const DEMO_STEP_COUNT = 5;

export function completedSteps(elapsedMs) {
  return Math.min(DEMO_STEP_COUNT, Math.max(0, Math.floor(elapsedMs / DEMO_STEP_MS)));
}

export function pageUrl(location) {
  return location.origin + location.pathname;
}
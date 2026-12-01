/** Short vibration patterns for decisive moments. Off when the player mutes haptics. */

let enabled = true;

export function setVibrationEnabled(on: boolean) {
  enabled = on;
}

export function isVibrationEnabled() {
  return enabled;
}

export type BuzzKind = "goal" | "miss" | "stop";

const PATTERNS: Record<BuzzKind, number[]> = {
  goal: [18, 36, 42],
  stop: [16, 28, 16],
  miss: [32],
};

export function buzzPattern(kind: BuzzKind): number[] {
  return PATTERNS[kind];
}

export function buzz(kind: BuzzKind) {
  if (!enabled || typeof navigator === "undefined" || typeof navigator.vibrate !== "function") return;
  try {
    navigator.vibrate(PATTERNS[kind]);
  } catch {
    /* vibration unavailable */
  }
}

/** Map a pitch-board outcome to a haptic (and to which result sound to use). */
export function buzzForOutcome(outcome: "goal" | "miss" | "stop" | "beaten" | "close" | null): BuzzKind | null {
  if (outcome === "goal") return "goal";
  if (outcome === "stop") return "stop";
  if (outcome === "miss" || outcome === "beaten" || outcome === "close") return "miss";
  return null;
}

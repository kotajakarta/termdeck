export interface TouchSample {
  dy: number;
  time: number;
}

export interface FlingStep {
  deltaPx: number;
  nextSpeed: number;
}

export interface LineScrollResult {
  lines: number;
  remainder: number;
}

const DEFAULT_WINDOW_MS = 90;
const DEFAULT_MAX_PAUSE_MS = 80;
const MAX_FLING_VELOCITY_PX_PER_MS = 8;
const MAX_FLING_FRAME_DT_MS = 32;
const DEFAULT_FLING_FRICTION = 0.94;
const DEFAULT_FLING_STOP_VELOCITY = 0.03;

/** True when the terminal is in normal scrollback mode and scrolled above the latest prompt line. */
export function isScrolledUp(
  bufferType: "normal" | "alternate",
  baseY: number,
  viewportY: number,
): boolean {
  return bufferType === "normal" && baseY > 0 && viewportY < baseY;
}

/** True when scrollback can still move in the sign direction of deltaPx without hitting a boundary. */
export function canScrollInDirection(
  viewportY: number,
  baseY: number,
  deltaPx: number,
): boolean {
  if (baseY <= 0 || deltaPx === 0) return false;
  if (deltaPx < 0) return viewportY > 0;
  return viewportY < baseY;
}

/** Keeps recent touch deltas within a short rolling time window for smooth fling estimation. */
export function recordTouchSample(
  samples: readonly TouchSample[],
  dy: number,
  time: number,
  windowMs: number = DEFAULT_WINDOW_MS,
): TouchSample[] {
  const cutoff = time - windowMs;
  const recent = samples.filter((s) => s.time >= cutoff);
  recent.push({ dy, time });
  return recent;
}

/** Computes average finger speed (px/ms) across the recent rolling window, clamped against timestamp jitter. */
export function computeFlingVelocity(
  samples: readonly TouchSample[],
  nowMs: number,
  windowMs: number = DEFAULT_WINDOW_MS,
  maxPauseMs: number = DEFAULT_MAX_PAUSE_MS,
): number {
  const cutoff = nowMs - windowMs;
  const recent = samples.filter((s) => s.time >= cutoff);
  if (recent.length === 0) return 0;
  const last = recent[recent.length - 1];
  if (nowMs - last.time > maxPauseMs) return 0;

  let totalDy = 0;
  for (const sample of recent) {
    totalDy += sample.dy;
  }
  const first = recent[0];
  const elapsedMs = Math.max(last.time - first.time, 16);
  const rawVelocity = totalDy / elapsedMs;
  return Math.max(-MAX_FLING_VELOCITY_PX_PER_MS, Math.min(MAX_FLING_VELOCITY_PX_PER_MS, rawVelocity));
}

/** Advances fling momentum by one animation frame, clamping dt so dropped frames never jump. */
export function stepFling(
  speed: number,
  dtMs: number,
  friction: number = DEFAULT_FLING_FRICTION,
  stopVelocity: number = DEFAULT_FLING_STOP_VELOCITY,
): FlingStep {
  const clampedDt = Math.min(Math.max(dtMs, 0), MAX_FLING_FRAME_DT_MS);
  const deltaPx = speed * clampedDt;
  const decayed = speed * Math.pow(friction, clampedDt / 16);
  const nextSpeed = Math.abs(decayed) > stopVelocity ? decayed : 0;
  return { deltaPx, nextSpeed };
}

/** Accumulates pixel travel into discrete line steps for alternate-screen or mouse-tracking apps. */
export function accumulateScrollLines(
  remainder: number,
  dy: number,
  rowHeight: number,
): LineScrollResult {
  if (rowHeight <= 0) return { lines: 0, remainder: 0 };
  const total = remainder + dy;
  const lines = Math.trunc(total / rowHeight);
  return {
    lines,
    remainder: total - lines * rowHeight,
  };
}

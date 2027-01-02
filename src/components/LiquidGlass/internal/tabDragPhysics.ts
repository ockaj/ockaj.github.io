import { clamp } from "motion/react";
import { REF_VELOCITY, type TabGeometry, type TabValue } from "./tabScaleMath";

export const BASE_PILL_WIDTH = 100;
export const BASE_PILL_HEIGHT = 42;
const UNIFORM_TAB_TOLERANCE_PX = 1;

/** Returns true when all measured tabs share identical dimensions within tolerance. */
export function areTabsUniformSize(
  tabs: readonly TabGeometry[],
  tolerancePx = UNIFORM_TAB_TOLERANCE_PX,
): boolean {
  if (tabs.length === 0) return false;
  const first = tabs[0];
  if (first.width <= 0 || first.height <= 0) return false;
  for (let i = 1; i < tabs.length; i++) {
    const tab = tabs[i];
    if (
      tab.width <= 0 ||
      tab.height <= 0 ||
      Math.abs(tab.width - first.width) > tolerancePx ||
      Math.abs(tab.height - first.height) > tolerancePx
    ) {
      return false;
    }
  }
  return true;
}

export interface MeasuredTabBox {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Measures an element's untransformed container-local box preserving sub-pixel precision. */
export function measureElementBoxInContainer(
  el: HTMLElement,
  containerRect: DOMRect,
  containerScaleX: number,
  containerScaleY: number,
): MeasuredTabBox | null {
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  return {
    left: (rect.left - containerRect.left) / containerScaleX,
    top: (rect.top - containerRect.top) / containerScaleY,
    width: rect.width / containerScaleX,
    height: rect.height / containerScaleY,
  };
}
export const DRAG_THRESHOLD_PX = 10;
export const DECELERATION_RATE = 0.998;
export const TAB_BAR_DECELERATION_RATE = 0.992;
export const MAX_BOUNDARY_SQUISH_SCALE_X = 0.12;
const BOUNDARY_SQUISH_CONSTANT = 0.45;
const VELOCITY_BUFFER_SIZE = 12;
const VELOCITY_WINDOW_MS = 100;
const VELOCITY_PAUSE_TIMEOUT_MS = 80;
const MAX_RELEASE_VELOCITY = 4000;

export interface BoundarySquishResult {
  centerX: number;
  squishScaleX: number;
  squishScaleY: number;
}

interface VelocitySampler {
  reset: (x: number, nowMs: number) => void;
  push: (x: number, nowMs: number) => void;
  sample: (nowMs: number) => number;
}

/** Exponential momentum projection (0.998 deceleration rate) */
export function projectMomentum(
  velocityPxPerSec: number,
  decelerationRate = DECELERATION_RATE,
): number {
  if (
    !Number.isFinite(velocityPxPerSec) ||
    !Number.isFinite(decelerationRate) ||
    decelerationRate <= 0 ||
    decelerationRate >= 1
  ) {
    return 0;
  }
  return (
    ((velocityPxPerSec / 1000) * decelerationRate) / (1 - decelerationRate)
  );
}

/** Soft-boundary progressive edge resistance */
function applyRubberBand(
  overshoot: number,
  dimension: number,
  constant = 0.55,
): number {
  if (
    !Number.isFinite(overshoot) ||
    !Number.isFinite(dimension) ||
    !Number.isFinite(constant) ||
    dimension <= 0 ||
    constant <= 0
  ) {
    return 0;
  }
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

function resolveSquishWidth(tabWidth: number, fallbackWidth: number): number {
  if (tabWidth > 0) return tabWidth;
  if (Number.isFinite(fallbackWidth) && fallbackWidth > 0) return fallbackWidth;
  return BASE_PILL_WIDTH;
}

function writeSquishResult(
  out: BoundarySquishResult | undefined,
  centerX: number,
  squishScaleX: number,
  squishScaleY: number,
): BoundarySquishResult {
  if (out) {
    out.centerX = centerX;
    out.squishScaleX = squishScaleX;
    out.squishScaleY = squishScaleY;
    return out;
  }
  return { centerX, squishScaleX, squishScaleY };
}

function computeLeftWallSquish(
  overshoot: number,
  first: TabGeometry,
  baseWidth: number,
  out?: BoundarySquishResult,
): BoundarySquishResult {
  const safeWidth = resolveSquishWidth(first.width, baseWidth);
  const maxSquishPx = safeWidth * MAX_BOUNDARY_SQUISH_SCALE_X;
  const squishPx = applyRubberBand(
    Math.abs(overshoot),
    maxSquishPx,
    BOUNDARY_SQUISH_CONSTANT,
  );
  const squishScaleX = Math.max(0.01, 1 - squishPx / safeWidth);
  const effectiveWidth = safeWidth * squishScaleX;
  const centerX = first.left + effectiveWidth / 2;

  return writeSquishResult(out, centerX, squishScaleX, 1);
}

function computeRightWallSquish(
  overshoot: number,
  last: TabGeometry,
  baseWidth: number,
  out?: BoundarySquishResult,
): BoundarySquishResult {
  const safeWidth = resolveSquishWidth(last.width, baseWidth);
  const maxSquishPx = safeWidth * MAX_BOUNDARY_SQUISH_SCALE_X;
  const squishPx = applyRubberBand(
    Math.abs(overshoot),
    maxSquishPx,
    BOUNDARY_SQUISH_CONSTANT,
  );
  const squishScaleX = Math.max(0.01, 1 - squishPx / safeWidth);
  const effectiveWidth = safeWidth * squishScaleX;
  const centerX = last.left + last.width - effectiveWidth / 2;

  return writeSquishResult(out, centerX, squishScaleX, 1);
}

/**
 * Computes boundary collision squish physics when a tab pill is dragged past track endpoints.
 * The outer edge remains firmly pinned against the wall (first.left or last.right)
 * while only the trailing inner edge squishes inward with subtle, physical rubber resistance (~10%-12% max).
 */
export function computeBoundarySquish(
  rawCenterX: number,
  baseWidth: number,
  tabs: readonly TabGeometry[],
  out?: BoundarySquishResult,
): BoundarySquishResult {
  if (tabs.length === 0 || !Number.isFinite(rawCenterX)) {
    return writeSquishResult(
      out,
      Number.isFinite(rawCenterX) ? rawCenterX : 0,
      1,
      1,
    );
  }

  const first = tabs[0];
  if (rawCenterX < first.centerX) {
    return computeLeftWallSquish(
      rawCenterX - first.centerX,
      first,
      baseWidth,
      out,
    );
  }

  const last = tabs[tabs.length - 1];
  if (rawCenterX > last.centerX) {
    return computeRightWallSquish(
      rawCenterX - last.centerX,
      last,
      baseWidth,
      out,
    );
  }

  return writeSquishResult(out, rawCenterX, 1, 1);
}

/**
 * Resolves rebound recoil velocity to supply to the spring oscillator upon pointer release
 * from an overdrag boundary state.
 *
 * @param overdragPx Signed past-boundary displacement (negative at left boundary, positive at right boundary, 0 in-bounds).
 * @param releaseVelocity Pointer release velocity in px/s.
 * @returns Rebound velocity in px/s, directed inward towards the track.
 */
export function resolveReleaseRecoilVelocity(
  overdragPx: number,
  releaseVelocity: number,
): number {
  const safeVel = Number.isFinite(releaseVelocity) ? releaseVelocity : 0;
  if (!Number.isFinite(overdragPx) || Math.abs(overdragPx) < 0.001) {
    return clamp(-MAX_RELEASE_VELOCITY, MAX_RELEASE_VELOCITY, safeVel);
  }

  // If pointer was moving outward deeper into the wall, clamp to 0 so the inward spring immediately accelerates it back.
  // If moving inward back toward the track, pass the natural inward momentum into the spring.
  const isOutward =
    (overdragPx > 0 && safeVel > 0) || (overdragPx < 0 && safeVel < 0);
  const velocity = isOutward ? 0 : safeVel;

  return clamp(-MAX_RELEASE_VELOCITY, MAX_RELEASE_VELOCITY, velocity);
}

/** Tightly bounds pill center within the track with a <= 1.8px inner cushion */
export function clampPillCenterForEdgePull(
  rawCenterX: number,
  tabs: readonly TabGeometry[],
): number {
  if (tabs.length === 0 || !Number.isFinite(rawCenterX)) return 0;
  const first = tabs[0];
  const last = tabs[tabs.length - 1];

  if (rawCenterX < first.centerX) {
    const overshoot = rawCenterX - first.centerX;
    return first.centerX + applyRubberBand(overshoot, 3, 0.4) * 0.6;
  }
  if (rawCenterX > last.centerX) {
    const overshoot = rawCenterX - last.centerX;
    return last.centerX + applyRubberBand(overshoot, 3, 0.4) * 0.6;
  }
  return rawCenterX;
}

/** Clamps horizontal pill scale so velocity/flight stretch never escapes the outer end-caps */
export function clampPillScaleXForTrack(
  pillCenterX: number,
  baseWidth: number,
  candidateScaleX: number,
  tabs: readonly TabGeometry[],
  maxEdgeOverhangPx = 4.5,
): number {
  if (
    tabs.length === 0 ||
    !Number.isFinite(pillCenterX) ||
    !Number.isFinite(baseWidth) ||
    !Number.isFinite(candidateScaleX) ||
    baseWidth <= 0
  ) {
    return candidateScaleX;
  }

  const first = tabs[0];
  const last = tabs[tabs.length - 1];
  const minLeft = first.left - maxEdgeOverhangPx;
  const maxRight = last.left + last.width + maxEdgeOverhangPx;

  const maxHalfLeft = Math.max(0, pillCenterX - minLeft);
  const maxHalfRight = Math.max(0, maxRight - pillCenterX);
  const allowedHalfWidth = Math.min(maxHalfLeft, maxHalfRight);
  const maxScaleX = Math.max(0.01, (allowedHalfWidth * 2) / baseWidth);

  return Math.min(candidateScaleX, maxScaleX);
}

/** Zero-allocation piecewise-linear interpolation of a tab box field along centerX */
export function interpolateTabField(
  centerX: number,
  tabs: readonly TabGeometry[],
  field: "width" | "height" | "top",
  fallback: number,
): number {
  if (tabs.length === 0 || !Number.isFinite(centerX)) {
    return fallback;
  }
  const first = tabs[0];
  if (tabs.length === 1 || centerX <= first.centerX) {
    return first[field];
  }
  const last = tabs[tabs.length - 1];
  if (centerX >= last.centerX) {
    return last[field];
  }

  let lo = 0;
  let hi = tabs.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (tabs[mid].centerX <= centerX) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  const a = tabs[lo];
  const b = tabs[hi];
  const span = b.centerX - a.centerX;
  const t = span > 0 ? clamp(0, 1, (centerX - a.centerX) / span) : 0;
  return a[field] + (b[field] - a[field]) * t;
}

export function resolveNearestTab(
  targetCenterX: number,
  tabs: readonly TabGeometry[],
): TabValue | null {
  if (tabs.length === 0) return null;
  if (!Number.isFinite(targetCenterX) || tabs.length === 1) {
    return tabs[0].value;
  }
  if (targetCenterX <= tabs[0].centerX) return tabs[0].value;
  const lastIdx = tabs.length - 1;
  if (targetCenterX >= tabs[lastIdx].centerX) return tabs[lastIdx].value;

  let lo = 0;
  let hi = lastIdx;
  while (hi - lo > 1) {
    const mid = (lo + hi) >>> 1;
    if (tabs[mid].centerX <= targetCenterX) {
      lo = mid;
    } else {
      hi = mid;
    }
  }
  return targetCenterX - tabs[lo].centerX <= tabs[hi].centerX - targetCenterX
    ? tabs[lo].value
    : tabs[hi].value;
}

/** Pre-allocated circular ring buffer for zero-allocation drag velocity sampling */
export function createVelocitySampler(): VelocitySampler {
  const xs = new Float64Array(VELOCITY_BUFFER_SIZE);
  const ts = new Float64Array(VELOCITY_BUFFER_SIZE);
  let head = 0;
  let count = 0;

  return {
    reset: (x, nowMs) => {
      if (!Number.isFinite(x) || !Number.isFinite(nowMs)) {
        head = 0;
        count = 0;
        return;
      }
      xs[0] = x;
      ts[0] = nowMs;
      head = 1;
      count = 1;
    },
    push: (x, nowMs) => {
      if (!Number.isFinite(x) || !Number.isFinite(nowMs)) return;
      xs[head] = x;
      ts[head] = nowMs;
      head = (head + 1) % VELOCITY_BUFFER_SIZE;
      if (count < VELOCITY_BUFFER_SIZE) {
        count++;
      }
    },
    sample: (nowMs) => {
      if (count < 2 || !Number.isFinite(nowMs)) return 0;
      const newestIdx =
        (head - 1 + VELOCITY_BUFFER_SIZE) % VELOCITY_BUFFER_SIZE;
      const newestT = ts[newestIdx];
      const newestX = xs[newestIdx];

      if (nowMs - newestT > VELOCITY_PAUSE_TIMEOUT_MS) {
        return 0;
      }

      let oldestIdx = newestIdx;
      for (let offset = 1; offset < count; offset++) {
        const idx =
          (newestIdx - offset + VELOCITY_BUFFER_SIZE) % VELOCITY_BUFFER_SIZE;
        if (newestT - ts[idx] > VELOCITY_WINDOW_MS) {
          break;
        }
        oldestIdx = idx;
      }

      const dt = newestT - ts[oldestIdx];
      if (dt <= 0) return 0;

      const safeDt = Math.max(dt, 4);
      const velocity = ((newestX - xs[oldestIdx]) / safeDt) * 1000;
      return clamp(-MAX_RELEASE_VELOCITY, MAX_RELEASE_VELOCITY, velocity);
    },
  };
}

const LAYOUT_ROUNDING_TOLERANCE_PX = 0.6;

/**
 * Recovers the ancestor CSS transform scale (e.g. modal enter `scale: 0.95 -> 1`)
 * by comparing a container's transformed bounding rect against its untransformed layout box.
 * Returns `1` when within subpixel rounding tolerance so unscaled measurements keep full precision.
 */
export function resolveContainerTransformScale(
  rectWidth: number,
  rectHeight: number,
  layoutWidth: number,
  layoutHeight: number,
): { scaleX: number; scaleY: number } {
  const tolX = Math.min(LAYOUT_ROUNDING_TOLERANCE_PX, layoutWidth * 0.005);
  const tolY = Math.min(LAYOUT_ROUNDING_TOLERANCE_PX, layoutHeight * 0.005);
  const scaleX =
    layoutWidth > 0 &&
    Number.isFinite(rectWidth) &&
    rectWidth > 0 &&
    Math.abs(rectWidth - layoutWidth) > tolX
      ? rectWidth / layoutWidth
      : 1;
  const scaleY =
    layoutHeight > 0 &&
    Number.isFinite(rectHeight) &&
    rectHeight > 0 &&
    Math.abs(rectHeight - layoutHeight) > tolY
      ? rectHeight / layoutHeight
      : 1;
  return { scaleX, scaleY };
}

const DRAG_ACCEL_DEADZONE = 0.02;
const DRAG_ACCEL_GAIN = 0.11;
const DRAG_ACCEL_MAX_COMPRESS = 0.6;

/**
 * Maps the rate of change of spring-smoothed drag speed (normalized speed / s)
 * to a bounded bidirectional stretch factor in [-0.6, +1.0]:
 * stretches on acceleration (takeoff), stays neutral during steady velocity,
 * and gently contracts on deceleration (arrival/stop).
 */
export function computeDragAccelerationStretch(
  speedAcceleration: number,
): number {
  if (
    !Number.isFinite(speedAcceleration) ||
    Math.abs(speedAcceleration) < DRAG_ACCEL_DEADZONE
  ) {
    return 0;
  }
  const maxMagnitude = speedAcceleration > 0 ? 1 : DRAG_ACCEL_MAX_COMPRESS;
  return (
    maxMagnitude *
    Math.tanh((speedAcceleration * DRAG_ACCEL_GAIN) / maxMagnitude)
  );
}

export function computeDragVelocityScaleY(
  velocity: number,
  tabCount: number,
  baseScaleY: number,
  prefersReducedMotion = false,
  refVelocity = REF_VELOCITY,
): number {
  if (prefersReducedMotion || Math.abs(velocity) < 5) return baseScaleY;
  const isBinary = tabCount > 0 && tabCount <= 2;
  const countMult = tabCount > 0 ? clamp(0.4, 1.0, (tabCount - 1) / 3) : 1.0;
  const ratio = Math.min(1.0, Math.abs(velocity) / refVelocity);
  const maxYCompress = isBinary ? 0.0 : 0.018;
  return baseScaleY * (1 - maxYCompress * ratio * countMult);
}

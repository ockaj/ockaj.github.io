import { clamp, type Transition } from "motion/react";
import { SPRING } from "../../../utils/springConfig";
import { hoverDelta, scaleDeltas } from "./config";
import type { TabOrientation } from "./types";

export type TabValue = string | number;
type TabFlightPhase = "idle" | "flight" | "landing";

export const TRAVEL_IMPULSE_MS = 120;
export const FLIGHT_SETTLE_MS = 120;
export const LANDING_PULSE_MS = 180;
export const REF_VELOCITY = 1800;

export interface TabGeometry {
  value: TabValue;
  left: number;
  top: number;
  width: number;
  height: number;
  centerX: number;
}

/** Spring for tactile landing settle matched to dragWidth cadence (response ~0.30s, damping ~0.85) */
export const SETTLE_SPRING = SPRING.dragWidth;

interface BaseScales {
  scaleX: number;
  scaleY: number;
}

export interface TabsPhysicsState {
  activeValue: TabValue;
  activeDistance: number;
  activePhase: TabFlightPhase;
  hoveredValue: TabValue | null;
  hoverDistance: number;
  hoverMoving: boolean;
  hoverVelocity: number;
  pressedValue: TabValue | null;
  isDragging: boolean;
  dragPreviewValue: TabValue | null;
  isPillAnimating: boolean;
  tabCount: number;
}

export interface TabSnapshotSlice {
  mask: number;
  effectiveDistance: number;
  tabCount: number;
  hoverVelocity: number;
  isDragging: boolean;
  isPillAnimating: boolean;
}

export interface TabSnapshotConfig {
  orientation: TabOrientation;
  isMobileNav: boolean;
  prefersReducedMotion: boolean;
}

export interface TabRenderSnapshot {
  isActive: boolean;
  isDragPreview: boolean;
  hasDragPreview: boolean;
  showHighlight: boolean;
  isNavbarActive: boolean;
  willChange: boolean;
  targetScaleX: number;
  targetScaleY: number;
  scaleSpring: Transition;
  scaleSpringX: Transition;
  scaleSpringY: Transition;
}

export function computeDragVelocityScaleX(
  velocity: number,
  tabCount: number,
  baseScaleX: number,
  prefersReducedMotion = false,
  refVelocity = REF_VELOCITY,
): number {
  if (prefersReducedMotion || Math.abs(velocity) < 5) return baseScaleX;
  const isBinary = tabCount > 0 && tabCount <= 2;
  const countMult = tabCount > 0 ? clamp(0.4, 1.0, (tabCount - 1) / 3) : 1.0;
  const ratio = Math.min(1.0, Math.abs(velocity) / refVelocity);
  const maxX = isBinary ? 0.035 : 0.12;
  return baseScaleX * (1 + maxX * ratio * countMult);
}

function computeHorizontalVelocityScaleY(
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
  const travelCompressY = 1 - maxYCompress * ratio * countMult;
  return baseScaleY > 1.001
    ? 1 + (baseScaleY - 1) * 0.45 * travelCompressY
    : travelCompressY;
}

function computeVerticalVelocityScales(
  velocity: number,
  tabCount: number,
  baseScales: BaseScales,
  refVelocity: number,
): BaseScales {
  const isBinary = tabCount > 0 && tabCount <= 2;
  const countMult = tabCount > 0 ? clamp(0.4, 1.0, (tabCount - 1) / 3) : 1.0;
  const ratio = Math.min(1.0, Math.abs(velocity) / refVelocity);
  const maxY = isBinary ? 0.035 : 0.1;
  const maxXCompress = isBinary ? 0.0 : 0.018;
  const travelStretchY = 1 + maxY * ratio * countMult;
  const travelCompressX = 1 - maxXCompress * ratio * countMult;

  const scaleX =
    baseScales.scaleX > 1.001
      ? 1 + (baseScales.scaleX - 1) * 0.45 * travelCompressX
      : travelCompressX;
  return { scaleX, scaleY: baseScales.scaleY * travelStretchY };
}

export function computeVelocityScales(
  velocity: number,
  orientation: TabOrientation,
  tabCount: number,
  baseScales: BaseScales = { scaleX: 1, scaleY: 1 },
  refVelocity = REF_VELOCITY,
  prefersReducedMotion = false,
): BaseScales {
  if (prefersReducedMotion || Math.abs(velocity) < 5) {
    return baseScales;
  }
  if (orientation === "vertical") {
    return computeVerticalVelocityScales(
      velocity,
      tabCount,
      baseScales,
      refVelocity,
    );
  }
  return {
    scaleX: computeDragVelocityScaleX(
      velocity,
      tabCount,
      baseScales.scaleX,
      false,
      refVelocity,
    ),
    scaleY: computeHorizontalVelocityScaleY(
      velocity,
      tabCount,
      baseScales.scaleY,
      false,
      refVelocity,
    ),
  };
}

function computeTravelScales(
  tabDistance: number,
  tabCount: number,
  orientation: TabOrientation,
) {
  const isBinary = tabCount > 0 && tabCount <= 2;
  const countMultiplier =
    tabCount > 0 ? clamp(0.4, 1.0, (tabCount - 1) / 3) : 1.0;
  const delta = Math.max(1, tabDistance);

  if (orientation === "vertical") {
    const maxY = isBinary ? 0.035 : 0.1;
    const stretchY =
      1 + Math.min(maxY, (0.035 + delta * 0.02) * countMultiplier);
    const compressX = isBinary
      ? 1.0
      : 1 - Math.min(0.018, (0.006 + delta * 0.0035) * countMultiplier);
    return { targetScaleX: compressX, targetScaleY: stretchY };
  }

  const maxX = isBinary ? 0.035 : 0.12;
  const stretchX = 1 + Math.min(maxX, (0.04 + delta * 0.025) * countMultiplier);
  const compressY = isBinary
    ? 1.0
    : 1 - Math.min(0.018, (0.006 + delta * 0.0035) * countMultiplier);
  return { targetScaleX: stretchX, targetScaleY: compressY };
}

function computeHoverScales(
  isMobileNav: boolean,
  dimensions: { width: number; height: number },
) {
  const delta = isMobileNav ? hoverDelta.mobile : hoverDelta.desktop;
  return {
    targetScaleX: 1 + (2 * delta) / dimensions.width,
    targetScaleY: 1 + (2 * delta) / dimensions.height,
  };
}

function computeHoverTravelScales(
  hover: { targetScaleX: number; targetScaleY: number },
  travel: { targetScaleX: number; targetScaleY: number },
  orientation: TabOrientation,
) {
  if (orientation === "vertical") {
    return {
      targetScaleX: 1 + (hover.targetScaleX - 1) * 0.45 * travel.targetScaleX,
      targetScaleY: hover.targetScaleY * travel.targetScaleY,
    };
  }
  return {
    targetScaleX: hover.targetScaleX * travel.targetScaleX,
    targetScaleY: 1 + (hover.targetScaleY - 1) * 0.45 * travel.targetScaleY,
  };
}

function computePressScales(
  isMobileNav: boolean,
  dimensions: { width: number; height: number },
) {
  const tapDelta = isMobileNav
    ? scaleDeltas.tap.mobile
    : scaleDeltas.tap.desktop;
  return {
    targetScaleX: 1 + (2 * tapDelta) / dimensions.width,
    targetScaleY: 1 + (2 * tapDelta) / dimensions.height,
  };
}

function computeActiveFlightScales(
  orientation: TabOrientation,
  isMobileNav: boolean,
  dimensions: { width: number; height: number },
  travel: { targetScaleX: number; targetScaleY: number },
) {
  const press = computePressScales(isMobileNav, dimensions);
  if (orientation === "vertical") {
    return {
      targetScaleX: press.targetScaleX,
      targetScaleY: press.targetScaleY + (travel.targetScaleY - 1) * 0.25,
    };
  }
  return {
    targetScaleX: press.targetScaleX + (travel.targetScaleX - 1) * 0.25,
    targetScaleY: press.targetScaleY,
  };
}

function computeFlightScales(
  orientation: TabOrientation,
  isMobileNav: boolean,
  dimensions: { width: number; height: number },
  tabDistance: number,
  tabCount: number,
  isHoverActive: boolean,
  velocity?: number,
  prefersReducedMotion = false,
  isActiveFlight = false,
) {
  if (velocity !== undefined && Math.abs(velocity) >= 5) {
    const baseScales: BaseScales = isHoverActive
      ? (() => {
          const h = computeHoverScales(isMobileNav, dimensions);
          return { scaleX: h.targetScaleX, scaleY: h.targetScaleY };
        })()
      : { scaleX: 1, scaleY: 1 };
    const scales = computeVelocityScales(
      velocity,
      orientation,
      tabCount,
      baseScales,
      REF_VELOCITY,
      prefersReducedMotion,
    );
    return { targetScaleX: scales.scaleX, targetScaleY: scales.scaleY };
  }

  const travel = computeTravelScales(tabDistance, tabCount, orientation);
  if (isActiveFlight) {
    return computeActiveFlightScales(
      orientation,
      isMobileNav,
      dimensions,
      travel,
    );
  }
  if (isHoverActive) {
    const hover = computeHoverScales(isMobileNav, dimensions);
    return computeHoverTravelScales(hover, travel, orientation);
  }
  return travel;
}

interface ScaleResolutionParams {
  isPressed: boolean;
  isHoverActive: boolean;
  isTraveling: boolean;
  isActiveFlight: boolean;
  orientation: TabOrientation;
  isMobileNav: boolean;
  dimensions: { width: number; height: number };
  tabDistance: number;
  prefersReducedMotion: boolean;
  tabCount: number;
  velocity?: number;
}

function resolveTargetScales({
  isPressed,
  isHoverActive,
  isTraveling,
  isActiveFlight,
  orientation,
  isMobileNav,
  dimensions,
  tabDistance,
  prefersReducedMotion,
  tabCount,
  velocity,
}: ScaleResolutionParams) {
  if (prefersReducedMotion) {
    return { targetScaleX: 1, targetScaleY: 1 };
  }

  if (isPressed) {
    return computePressScales(isMobileNav, dimensions);
  }

  const hasVelocity = velocity !== undefined && Math.abs(velocity) >= 5;
  if (isTraveling && (tabDistance > 0 || hasVelocity)) {
    return computeFlightScales(
      orientation,
      isMobileNav,
      dimensions,
      tabDistance,
      tabCount,
      isHoverActive,
      velocity,
      prefersReducedMotion,
      isActiveFlight,
    );
  }

  if (isHoverActive) {
    return computeHoverScales(isMobileNav, dimensions);
  }

  return { targetScaleX: 1, targetScaleY: 1 };
}

export function shouldShowTabHighlight(
  isActive: boolean,
  isHovered: boolean,
  hoveredValue: TabValue | null,
  isTouchDevice: boolean,
): boolean {
  if (isTouchDevice) {
    return isActive;
  }
  return isHovered || (isActive && hoveredValue === null);
}

function evaluateTabFlags(
  state: TabsPhysicsState,
  val: TabValue,
  isTouchDevice: boolean,
) {
  const isActive = state.activeValue === val;
  const isTransitioning = isActive && state.activePhase === "flight";
  const isLanding = isActive && state.activePhase === "landing";
  const isHovered =
    !isTouchDevice && !state.isDragging && state.hoveredValue === val;
  const showHighlight =
    !state.isDragging &&
    shouldShowTabHighlight(
      isActive,
      isHovered,
      state.hoveredValue,
      isTouchDevice,
    );
  const isMovingHover = isHovered && state.hoverMoving;
  const isPressed =
    state.pressedValue === val ||
    (state.isDragging &&
      state.dragPreviewValue === val &&
      state.pressedValue !== null);
  const isDragPreview = state.isDragging && state.dragPreviewValue === val;
  const hasDragPreview = state.dragPreviewValue !== null;
  return {
    isActive,
    isTransitioning,
    isLanding,
    isHovered,
    showHighlight,
    isMovingHover,
    isPressed,
    isDragPreview,
    hasDragPreview,
  };
}

export function computeTabStateMask(
  state: TabsPhysicsState,
  val: TabValue,
  isTouchDevice: boolean,
): number {
  const flags = evaluateTabFlags(state, val, isTouchDevice);
  return (
    (flags.isActive ? 1 : 0) |
    (flags.isTransitioning ? 2 : 0) |
    (flags.isLanding ? 4 : 0) |
    (flags.isHovered ? 8 : 0) |
    (flags.showHighlight ? 16 : 0) |
    (flags.isMovingHover ? 32 : 0) |
    (flags.isPressed ? 64 : 0) |
    (flags.isDragPreview ? 128 : 0) |
    (flags.hasDragPreview ? 256 : 0)
  );
}

/** Pure selector returning the pill target tab value from store state. */
export function selectPillTargetValue(
  state: TabsPhysicsState,
  isTouchDevice: boolean,
): TabValue {
  if (state.isDragging && state.dragPreviewValue !== null) {
    return state.dragPreviewValue;
  }
  if (!isTouchDevice && state.hoveredValue !== null) {
    return state.hoveredValue;
  }
  return state.activeValue;
}

export const DRAGGABLE_TAB_ACTIVE_BIT = 1;
export const DRAGGABLE_TAB_TOUCH_DRAG_BIT = 2;
export const DRAGGABLE_TAB_LABEL_ACTIVE_BIT = 4;
export const DRAGGABLE_TAB_LABEL_PREVIEW_BIT = 8;

/**
 * Minimal primitive bitmask selector for draggable tab buttons:
 * zero object allocations, zero hover re-renders, and inactive tabs stay untouched on drag start/end.
 */
export function selectDraggableTabMask(
  state: TabsPhysicsState,
  val: TabValue,
): number {
  const isActive = state.activeValue === val;
  const canTouchDrag = !state.isDragging && isActive;
  const hasDragPreview = state.dragPreviewValue !== null;
  const isDragPreview = state.isDragging && state.dragPreviewValue === val;
  const isLabelActive = !hasDragPreview && isActive;

  return (
    (isActive ? DRAGGABLE_TAB_ACTIVE_BIT : 0) |
    (canTouchDrag ? DRAGGABLE_TAB_TOUCH_DRAG_BIT : 0) |
    (isLabelActive ? DRAGGABLE_TAB_LABEL_ACTIVE_BIT : 0) |
    (isDragPreview ? DRAGGABLE_TAB_LABEL_PREVIEW_BIT : 0)
  );
}

export interface HighlightSnapshotSlice extends TabSnapshotSlice {
  pillTargetValue: TabValue;
}

/** Flat primitive selector combining pill target and highlight snapshot for shallow store subscriptions. */
export function selectHighlightSnapshotSlice(
  state: TabsPhysicsState,
  isTouchDevice: boolean,
): HighlightSnapshotSlice {
  const pillTargetValue = selectPillTargetValue(state, isTouchDevice);
  const slice = selectTabSnapshotSlice(state, pillTargetValue, isTouchDevice);
  return {
    pillTargetValue,
    mask: slice.mask,
    effectiveDistance: slice.effectiveDistance,
    tabCount: slice.tabCount,
    hoverVelocity: slice.hoverVelocity,
    isDragging: slice.isDragging,
    isPillAnimating: slice.isPillAnimating,
  };
}

/** Pure selector extracting the minimal per-tab snapshot slice from store state. */
export function selectTabSnapshotSlice(
  state: TabsPhysicsState,
  val: TabValue,
  isTouchDevice: boolean,
): TabSnapshotSlice {
  const mask = computeTabStateMask(state, val, isTouchDevice);
  const isTransitioning = (mask & 2) !== 0;
  const isMovingHover = (mask & 32) !== 0;

  let effectiveDistance = 0;
  if (isMovingHover) {
    effectiveDistance = state.hoverDistance;
  } else if (isTransitioning) {
    effectiveDistance = state.activeDistance;
  }

  return {
    mask,
    effectiveDistance,
    tabCount: effectiveDistance > 0 ? state.tabCount : 0,
    hoverVelocity: isMovingHover ? state.hoverVelocity : 0,
    isDragging: state.isDragging,
    isPillAnimating: state.isPillAnimating,
  };
}

/** Pure render-time tab snapshot computation with explicit reactive config inputs. */
export function computeTabSnapshotFromSlice(
  slice: TabSnapshotSlice,
  dimensions: { width: number; height: number },
  config: TabSnapshotConfig,
): TabRenderSnapshot {
  const isActive = (slice.mask & 1) !== 0;
  const isTransitioning = (slice.mask & 2) !== 0;
  const isLanding = (slice.mask & 4) !== 0;
  const isHovered = (slice.mask & 8) !== 0;
  const showHighlight = (slice.mask & 16) !== 0;
  const isMovingHover = (slice.mask & 32) !== 0;
  const isPressed = (slice.mask & 64) !== 0;
  const isDragPreview = (slice.mask & 128) !== 0;
  const hasDragPreview = (slice.mask & 256) !== 0;

  const isHoverActive =
    isHovered ||
    isTransitioning ||
    isLanding ||
    slice.isDragging ||
    slice.isPillAnimating;

  const isTraveling = slice.effectiveDistance > 0;
  const isActiveFlight = isTransitioning && !isMovingHover;
  const currentVelocity = isMovingHover ? slice.hoverVelocity : undefined;

  const { targetScaleX, targetScaleY } = resolveTargetScales({
    isPressed,
    isHoverActive,
    isTraveling,
    isActiveFlight,
    orientation: config.orientation,
    isMobileNav: config.isMobileNav,
    dimensions,
    tabDistance: slice.effectiveDistance,
    prefersReducedMotion: config.prefersReducedMotion,
    tabCount: isTraveling ? slice.tabCount : 0,
    velocity: currentVelocity,
  });

  const useScaleWobble =
    !isTraveling &&
    (slice.isDragging || (isHovered && !isPressed && !slice.isPillAnimating));

  const scaleSpring =
    isLanding || (targetScaleX === 1 && targetScaleY === 1)
      ? SETTLE_SPRING
      : SPRING.glassScale;

  const scaleSpringX = useScaleWobble ? SPRING.glassHoverX : scaleSpring;
  const scaleSpringY = useScaleWobble ? SPRING.glassHoverY : scaleSpring;

  return {
    isActive,
    isDragPreview,
    hasDragPreview,
    showHighlight,
    isNavbarActive: isHoverActive || isPressed,
    willChange:
      !config.prefersReducedMotion &&
      (isHoverActive || isPressed || slice.isDragging || slice.isPillAnimating),
    targetScaleX,
    targetScaleY,
    scaleSpring,
    scaleSpringX,
    scaleSpringY,
  };
}

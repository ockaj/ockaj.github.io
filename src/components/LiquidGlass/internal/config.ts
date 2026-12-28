import type { CSSProperties } from "react";
import { SPRING } from "../../../utils/springConfig";

const CHROMATIC_DISPERSION =
  "inset 0 1.5px 2px -0.5px var(--color-dispersion-cyan), inset 0 -1.5px 2px -0.5px var(--color-dispersion-amber)";

export const INNER_GLASS_STYLE: CSSProperties = {
  boxShadow: `inset 0 1px 1px rgba(255, 255, 255, 0.24), inset 0 -1px 1px rgba(255, 255, 255, 0.05), inset 0 4px 8px rgba(255, 255, 255, 0.03), ${CHROMATIC_DISPERSION}`,
};

export const glassFeel = {
  pointer: {
    grow: 6,
    press: SPRING.glassPress,
    release: SPRING.glassRelease,
    releaseY: SPRING.glassReleaseY,
  },
  touch: {
    grow: 10,
    press: SPRING.glassTouchPress,
    release: SPRING.glassTouchRelease,
    releaseY: SPRING.glassTouchRelease,
  },
} as const;

// Ripple (instant hold-coupled press wash + smooth Gaussian distance falloff & release)
export const ripple = {
  minRadiusPx: 200,
  radiusMultiplier: 1.5,
  peakOpacity: 0.09,
  pillMaxHeightPx: 56,
  falloffPx: 90,
} as const;

// Scale deltas (pixels per side on tap/press)
export const scaleDeltas = {
  tap: { mobile: 2.5, desktop: 4.5 },
} as const;

// Absolute hover growth (pixels per side)
export const hoverDelta = {
  mobile: 1.5,
  desktop: 2.5,
} as const;

/** Standardized easing curves for consistent motion */
export const EASE = {
  /** Responsive ease-out curve for UI entrances (350ms) */
  out: [0.16, 1, 0.3, 1] as const,
  /** Immediate accelerated curve for UI exits (160ms) */
  exit: [0.4, 0, 1, 1] as const,
  /** Smooth in-out curve for continuous animations */
  inOut: [0.45, 0, 0.55, 1] as const,
} as const;

/** Standardized spring configs for consistent motion across all components */
export const SPRING = {
  /** Highlight pill sliding between nav/tab items */
  highlight: {
    type: "spring" as const,
    stiffness: 640,
    damping: 42,
    mass: 0.7,
    restDelta: 0.001,
  },
  /** Smooth spring for tab width morphing during drag (response ~0.30s, damping ~0.85) */
  dragWidth: {
    type: "spring" as const,
    stiffness: 439,
    damping: 35.6,
    mass: 1,
    restDelta: 0.01,
  },
  /** Single unified spring for drag velocity stretch/squish (response ~0.30s, damping ~0.80) */
  dragStretch: {
    type: "spring" as const,
    stiffness: 439,
    damping: 33.5,
    mass: 1,
    restDelta: 0.001,
  },
  /** Highlight pill wall collision damped harmonic snap-back recoil */
  pillWallRecoil: {
    type: "spring" as const,
    stiffness: 520,
    damping: 36,
    mass: 0.8,
    restDelta: 0.001,
  },
  /** Modals scaling in (Smooth 350ms critically damped spring) */
  modal: {
    type: "spring" as const,
    visualDuration: 0.35,
    bounce: 0,
    restDelta: 0.001,
  },
  /** Responsive interruptible exit spring for modals, drawers & backdrops */
  exit: {
    type: "spring" as const,
    visualDuration: 0.22,
    bounce: 0,
    restDelta: 0.005,
  },
  /** Hero elements & scroll indicator */
  hero: {
    type: "spring" as const,
    stiffness: 300,
    damping: 20,
  },
  /** Hero display headline critically damped entrance (bounce: 0, 550ms settle) */
  heroHeadline: {
    type: "spring" as const,
    visualDuration: 0.55,
    bounce: 0,
    restDelta: 0.001,
  },
  /** Section header & landmark reveal (critically damped spring) */
  section: {
    type: "spring" as const,
    visualDuration: 0.45,
    bounce: 0,
    restDelta: 0.001,
  },
  /** Navbar hamburger morphing */
  snappyMenu: {
    type: "spring" as const,
    visualDuration: 0.3,
    bounce: 0,
  },
  /** LiquidGlass scale & ripple physics */
  glassScale: {
    type: "spring" as const,
    stiffness: 400,
    damping: 15,
    mass: 0.6,
  },
  /** Out-of-phase tab hover wobble (X leads faster, Y follows softer) */
  glassHoverX: {
    type: "spring" as const,
    stiffness: 174,
    damping: 8.6,
    mass: 0.6,
  },
  glassHoverY: {
    type: "spring" as const,
    stiffness: 86,
    damping: 4.9,
    mass: 0.6,
  },
  /** Critically damped continuous spring for LiquidGlass press ripple (ζ ≈ 1.0) */
  glassRipple: {
    type: "spring" as const,
    stiffness: 180,
    damping: 26.8,
    mass: 1,
    restDelta: 0.0005,
    restSpeed: 0.005,
  },
  /** LiquidGlass dual-stage hold & recoil physics */
  glassPress: {
    type: "spring" as const,
    stiffness: 417.6,
    damping: 29.2,
    mass: 0.6,
  },
  glassRelease: {
    type: "spring" as const,
    stiffness: 230,
    damping: 14.5,
    mass: 0.6,
  },
  glassReleaseY: {
    type: "spring" as const,
    stiffness: 150,
    damping: 10.5,
    mass: 0.6,
  },
  glassTouchPress: {
    type: "spring" as const,
    stiffness: 515,
    damping: 27.3,
    mass: 0.6,
  },
  glassTouchRelease: {
    type: "spring" as const,
    stiffness: 250,
    damping: 11.8,
    mass: 0.6,
  },
  /** LiquidGlass mouse tracking physics (critically damped ~1.0 for responsive sheen) */
  glassMouse: {
    type: "spring" as const,
    damping: 23,
    stiffness: 220,
    mass: 0.6,
  },
  glassOpacity: {
    type: "spring" as const,
    damping: 20,
    stiffness: 120,
  },
  /** Mobile swipe initial entrance nudge (calm settle, minimal bounce) */
  nudge: {
    type: "spring" as const,
    visualDuration: 0.45,
    bounce: 0.08,
  },
  /** Process model diagram & stage crossfade transition */
  stage: {
    type: "spring" as const,
    visualDuration: 0.36,
    bounce: 0,
    restDelta: 0.001,
  },
  /** Hierarchical 40ms-delayed stage detail transition */
  stageDelayed: {
    type: "spring" as const,
    visualDuration: 0.36,
    bounce: 0,
    restDelta: 0.001,
    delay: 0.04,
  },
  stageExit: {
    type: "spring" as const,
    visualDuration: 0.24,
    bounce: 0,
    restDelta: 0.001,
  },
  /** MetricCountUp critically damped count spring (standard < 100) */
  countUp: {
    type: "spring" as const,
    duration: 0.5,
    bounce: 0,
  },
  /** MetricCountUp critically damped count spring (large >= 100) */
  countUpLarge: {
    type: "spring" as const,
    duration: 0.65,
    bounce: 0,
  },
} as const;

/** Standardized non-spring tween transitions */
export const TRANSITION = {
  /** Mobile carousel initial swipe affordance pull-back */
  nudgePull: {
    duration: 0.28,
    ease: EASE.inOut,
  },
  /** LoadingScreen header entrance */
  loadingHeader: {
    duration: 0.6,
    ease: EASE.out,
  },
  /** LoadingMethodologyChecklist indicator & ticker transition */
  loadingStep: {
    duration: 0.2,
    ease: EASE.out,
  },
  /** LoadingBpmnDiagram node activation fade */
  loadingNodeOpacity: {
    duration: 0.4,
  },
} as const;

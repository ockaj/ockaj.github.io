import type { Transition, Variants } from "motion/react";
import { EASE, SPRING, TRANSITION } from "./springConfig";
import { isBoneyardBuild } from "./boneyard";

/** Standardized Motion Stagger & Viewport animation variants across section components */

export const REDUCED_MOTION_TRANSITION = {
  duration: 0.15,
  ease: "easeOut" as const,
} as const;

export interface DirectionalFadeContext {
  direction: 1 | -1;
  reduced: boolean;
}

export function createDirectionalFadeVariants(
  offsetPx: number,
  enterTransition: Transition,
): Variants {
  return {
    enter: ({ direction, reduced }: DirectionalFadeContext) => ({
      opacity: 0,
      x: reduced ? 0 : offsetPx * direction,
    }),
    center: ({ reduced }: DirectionalFadeContext) => ({
      opacity: 1,
      x: 0,
      transition: reduced ? REDUCED_MOTION_TRANSITION : enterTransition,
    }),
    exit: ({ direction, reduced }: DirectionalFadeContext) => ({
      opacity: 0,
      x: reduced ? 0 : -offsetPx * direction,
      transition: reduced ? REDUCED_MOTION_TRANSITION : SPRING.stageExit,
    }),
  };
}

export const containerStaggerVariants = (staggerDelay = 0.045): Variants => ({
  hidden: {},
  visible: (prefersReducedMotion: boolean) => ({
    transition: {
      staggerChildren: prefersReducedMotion ? 0 : staggerDelay,
    },
  }),
});

export const cardStaggerVariants = {
  hidden: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    y: prefersReducedMotion ? 0 : 16,
  }),
  visible: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    y: 0,
    transition: prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : { duration: 0.35, ease: EASE.out },
  }),
};

export const modalVariants: Variants = {
  hidden: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    scale: prefersReducedMotion ? 1 : 0.98,
    y: 0,
    pointerEvents: "none",
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.exit,
  }),
  visible: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    scale: 1,
    y: 0,
    pointerEvents: "auto",
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.modal,
  }),
};

export const SECTION_ANIMATE = { opacity: 1, y: 0 };
export const SECTION_VIEWPORT = { once: true, margin: "0px 0px -40px 0px" };
export const SECTION_TRANSITION = SPRING.section;

export function getSectionRevealProps() {
  if (isBoneyardBuild()) {
    return { initial: "visible" as const };
  }
  return {
    initial: "hidden" as const,
    whileInView: "visible" as const,
    viewport: SECTION_VIEWPORT,
  };
}

export const getBackdropTransition = (prefersReducedMotion: boolean) =>
  prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : { duration: 0.2, ease: "easeOut" as const };

export const backdropVariants: Variants = {
  hidden: {
    opacity: 0,
    pointerEvents: "none",
  },
  visible: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    pointerEvents: "auto",
    transition: getBackdropTransition(prefersReducedMotion),
  }),
  exit: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    pointerEvents: "none",
    transition: getBackdropTransition(prefersReducedMotion),
  }),
};

export const mobileMenuPanelVariants: Variants = {
  hidden: (prefersReducedMotion: boolean) =>
    prefersReducedMotion
      ? { opacity: 0, pointerEvents: "none" }
      : {
          y: -6,
          scale: 0.98,
          opacity: 0,
          pointerEvents: "none",
        },
  visible: (prefersReducedMotion: boolean) => ({
    y: 0,
    scale: 1,
    opacity: 1,
    pointerEvents: "auto",
    transition: prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : SPRING.snappyMenu,
  }),
  exit: (prefersReducedMotion: boolean) =>
    prefersReducedMotion
      ? {
          opacity: 0,
          pointerEvents: "none",
          transition: REDUCED_MOTION_TRANSITION,
        }
      : {
          y: -6,
          scale: 0.98,
          opacity: 0,
          pointerEvents: "none",
          transition: SPRING.exit,
        },
};

export const heroContainerVariants: Variants = {
  hidden: { opacity: 1 },
  visible: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    transition: {
      staggerChildren: prefersReducedMotion ? 0 : 0.06,
      delayChildren: 0,
    },
  }),
};

export const heroNameVariants: Variants = {
  hidden: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    y: prefersReducedMotion ? 0 : 24,
    scale: prefersReducedMotion ? 1 : 0.98,
  }),
  visible: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : SPRING.heroHeadline,
  }),
};

export const heroItemVariants: Variants = {
  hidden: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    y: prefersReducedMotion ? 0 : 20,
  }),
  visible: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    y: 0,
    transition: prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : SPRING.heroHeadline,
  }),
};

export const heroScrollIndicatorVariants: Variants = {
  initial: { opacity: 1 },
  idle: {},
  hover: {},
};

export const heroScrollCircleVariants: Variants = {
  initial: { opacity: 0.25, scale: 1 },
  idle: { opacity: 0.75, scale: 1, transition: REDUCED_MOTION_TRANSITION },
  animate: {
    opacity: [0.25, 0.95, 0.25],
    scale: 1,
    transition: {
      opacity: {
        duration: 1.8,
        repeat: Infinity,
        repeatDelay: 0.6,
        delay: 0,
        ease: EASE.inOut,
      },
    },
  },
  hover: {
    opacity: 1,
    scale: 1.15,
    transition: SPRING.hero,
  },
};

export const heroScrollLineVariants: Variants = {
  initial: { opacity: 0.25, strokeDashoffset: 0 },
  idle: {
    opacity: 0.75,
    strokeDashoffset: 0,
    transition: REDUCED_MOTION_TRANSITION,
  },
  animate: {
    opacity: [0.25, 0.95, 0.25],
    strokeDashoffset: 0,
    transition: {
      opacity: {
        duration: 1.8,
        repeat: Infinity,
        repeatDelay: 0.6,
        delay: 0.3,
        ease: EASE.inOut,
      },
    },
  },
  hover: {
    opacity: 1,
    strokeDashoffset: [0, -6],
    transition: {
      strokeDashoffset: {
        ease: "linear" as const,
        duration: 0.5,
        repeat: Infinity,
      },
    },
  },
};

export const heroScrollArrowVariants: Variants = {
  initial: { opacity: 0.25, y: 0 },
  idle: { opacity: 0.75, y: 0, transition: REDUCED_MOTION_TRANSITION },
  animate: {
    opacity: [0.25, 0.95, 0.25],
    y: 0,
    transition: {
      opacity: {
        duration: 1.8,
        repeat: Infinity,
        repeatDelay: 0.6,
        delay: 0.6,
        ease: EASE.inOut,
      },
    },
  },
  hover: {
    opacity: 1,
    y: 1.5,
    transition: {
      opacity: SPRING.hero,
      y: SPRING.hero,
    },
  },
};

export const loadingNodeOpacityAnimate = (active: boolean) => ({
  opacity: active ? 1 : 0,
});
export const loadingNodeOpacityTransition = TRANSITION.loadingNodeOpacity;

export const loadingNodePulseAnimate = (active: boolean, reduced = false) => {
  if (!active) return { opacity: 0 };
  return { opacity: reduced ? 1 : [0.7, 1, 0.7] };
};
export const loadingNodePulseTransition = (active: boolean, reduced = false) =>
  reduced
    ? REDUCED_MOTION_TRANSITION
    : {
        opacity: {
          duration: 1.8,
          repeat: active ? Infinity : 0,
          repeatType: "reverse" as const,
          ease: EASE.inOut,
        },
      };

export const loadingScreenVariants: Variants = {
  visible: { opacity: 1 },
  exit: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.exit,
  }),
};

export const pdfActionsVariants: Variants = {
  hidden: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    scale: prefersReducedMotion ? 1 : 0.92,
  }),
  visible: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    scale: 1,
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.stage,
  }),
  exit: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    scale: prefersReducedMotion ? 1 : 0.92,
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.exit,
  }),
};

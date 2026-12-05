import type { Transition, Variants } from "motion/react";
import { EASE, SPRING } from "./springConfig";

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

export const containerStaggerVariants = (staggerDelay = 0.08) => ({
  hidden: {},
  visible: {
    transition: {
      staggerChildren: staggerDelay,
    },
  },
});

export const cardStaggerVariants = {
  hidden: (prefersReducedMotion: boolean | null) => ({
    opacity: 0,
    y: prefersReducedMotion ? 0 : 24,
  }),
  visible: (prefersReducedMotion: boolean | null) => ({
    opacity: 1,
    y: 0,
    transition: prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : { duration: 0.35, ease: EASE.out },
  }),
};

export const drawerContentVariants = {
  hidden: {},
  visible: (prefersReducedMotion: boolean | null) => ({
    transition: prefersReducedMotion
      ? { staggerChildren: 0, delayChildren: 0 }
      : {
          staggerChildren: 0.04,
          delayChildren: 0.05,
        },
  }),
};

export const drawerItemVariants = {
  hidden: (prefersReducedMotion: boolean | null) => ({
    opacity: 0,
    y: prefersReducedMotion ? 0 : 10,
  }),
  visible: (prefersReducedMotion: boolean | null) => ({
    opacity: 1,
    y: 0,
    transition: prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : SPRING.exit,
  }),
};

export const modalVariants: Variants = {
  hidden: (custom: { prefersReducedMotion: boolean; isMobile: boolean }) => {
    let scale = 0.95;
    if (custom.prefersReducedMotion) {
      scale = 1;
    } else if (custom.isMobile) {
      scale = 0.96;
    }
    return {
      opacity: 0,
      scale,
      y: 0,
      transition: custom.prefersReducedMotion
        ? REDUCED_MOTION_TRANSITION
        : SPRING.exit,
    };
  },
  visible: (custom: { prefersReducedMotion: boolean; isMobile: boolean }) => ({
    opacity: 1,
    scale: 1,
    y: 0,
    transition: custom.prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : SPRING.modal,
  }),
};

export const SECTION_ANIMATE = { opacity: 1, y: 0 };
export const SECTION_VIEWPORT = { once: true, margin: "0px 0px -40px 0px" };
export const SECTION_TRANSITION = {
  duration: 0.45,
  ease: EASE.out,
};

export const getBackdropTransition = (prefersReducedMotion: boolean | null) =>
  prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : { duration: 0.2, ease: "easeOut" as const };

export const mobileMenuBackdropVariants: Variants = {
  hidden: {
    opacity: 0,
    pointerEvents: "none",
  },
  visible: (prefersReducedMotion: boolean | null) => ({
    opacity: 1,
    pointerEvents: "auto",
    transition: getBackdropTransition(prefersReducedMotion),
  }),
  exit: (prefersReducedMotion: boolean | null) => ({
    opacity: 0,
    pointerEvents: "none",
    transition: getBackdropTransition(prefersReducedMotion),
  }),
};

export const mobileMenuPanelVariants: Variants = {
  hidden: (prefersReducedMotion: boolean | null) =>
    prefersReducedMotion
      ? { opacity: 0 }
      : {
          y: -6,
          scale: 0.98,
          opacity: 0,
        },
  visible: (prefersReducedMotion: boolean | null) => ({
    y: 0,
    scale: 1,
    opacity: 1,
    transition: prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : {
          ...SPRING.drawer,
          staggerChildren: 0.035,
          delayChildren: 0.03,
        },
  }),
  exit: (prefersReducedMotion: boolean | null) =>
    prefersReducedMotion
      ? { opacity: 0, transition: REDUCED_MOTION_TRANSITION }
      : {
          y: -6,
          scale: 0.98,
          opacity: 0,
          transition: SPRING.exit,
        },
};

export const mobileMenuItemVariants: Variants = {
  hidden: (prefersReducedMotion: boolean | null) =>
    prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: -4 },
  visible: (prefersReducedMotion: boolean | null) =>
    prefersReducedMotion
      ? { opacity: 1, transition: REDUCED_MOTION_TRANSITION }
      : {
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.2,
            ease: EASE.out,
          },
        },
};

export const heroContainerVariants: Variants = {
  hidden: { opacity: 1 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.15,
      delayChildren: 0.1,
    },
  },
};

export const heroNameVariants: Variants = {
  hidden: (prefersReducedMotion: boolean | null) => ({
    opacity: 0,
    y: prefersReducedMotion ? 0 : 28,
  }),
  visible: (prefersReducedMotion: boolean | null) => ({
    opacity: 1,
    y: 0,
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.hero,
  }),
};

export const heroItemVariants: Variants = {
  hidden: (prefersReducedMotion: boolean | null) => ({
    opacity: 0,
    y: prefersReducedMotion ? 0 : 20,
  }),
  visible: (prefersReducedMotion: boolean | null) => ({
    opacity: 1,
    y: 0,
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.hero,
  }),
};

export const heroScrollIndicatorVariants: Variants = {
  initial: { opacity: 1 },
  hover: {},
};

export const heroScrollCircleVariants: Variants = {
  initial: { stroke: "rgba(255, 255, 255, 0.12)", scale: 1 },
  animate: {
    stroke: [
      "rgba(255, 255, 255, 0.12)",
      "hsl(244, 75%, 76%)",
      "rgba(255, 255, 255, 0.12)",
    ],
    scale: 1,
    transition: {
      stroke: {
        duration: 1.8,
        repeat: Infinity,
        repeatDelay: 0.6,
        delay: 0,
        ease: "easeInOut" as const,
      },
    },
  },
  hover: {
    stroke: "hsl(244, 75%, 76%)",
    scale: 1.15,
    transition: SPRING.hero,
  },
};

export const heroScrollLineVariants: Variants = {
  initial: { stroke: "rgba(255, 255, 255, 0.12)", strokeDashoffset: 0 },
  animate: {
    stroke: [
      "rgba(255, 255, 255, 0.12)",
      "hsl(244, 75%, 76%)",
      "rgba(255, 255, 255, 0.12)",
    ],
    strokeDashoffset: 0,
    transition: {
      stroke: {
        duration: 1.8,
        repeat: Infinity,
        repeatDelay: 0.6,
        delay: 0.3,
        ease: "easeInOut" as const,
      },
    },
  },
  hover: {
    stroke: "hsl(244, 75%, 76%)",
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
  initial: { stroke: "rgba(255, 255, 255, 0.12)", y: 0 },
  animate: {
    stroke: [
      "rgba(255, 255, 255, 0.12)",
      "hsl(244, 75%, 76%)",
      "rgba(255, 255, 255, 0.12)",
    ],
    y: 0,
    transition: {
      stroke: {
        duration: 1.8,
        repeat: Infinity,
        repeatDelay: 0.6,
        delay: 0.6,
        ease: "easeInOut" as const,
      },
    },
  },
  hover: {
    stroke: "hsl(244, 75%, 76%)",
    y: 1.5,
    transition: {
      stroke: SPRING.hero,
      y: SPRING.hero,
    },
  },
};

export const loadingNodeOpacityAnimate = (active: boolean) => ({
  opacity: active ? 1 : 0,
});
export const loadingNodeOpacityTransition = { duration: 0.4 };

export const loadingNodePulseAnimate = (active: boolean) => ({
  opacity: active ? [0.7, 1, 0.7] : 0,
});
export const loadingNodePulseTransition = (active: boolean) => ({
  opacity: {
    duration: 1.8,
    repeat: active ? Infinity : 0,
    repeatType: "reverse" as const,
    ease: "easeInOut" as const,
  },
});

import {
  createContext,
  use,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { useMotionValue, type MotionValue } from "motion/react";
import {
  useIsMobile,
  useIsTouchDevice,
  usePrefersReducedMotion,
} from "../../../hooks/useMediaQuery";
import {
  createTabsController,
  type ReadonlyTabsStore,
  type TabsPhysicsController,
} from "./liquidGlassStore";
import type { TabValue } from "./tabScaleMath";
import type { TabOrientation, TabVariant } from "./types";
import type { RippleWillChange } from "./useRipple";

export interface TabSharedRipple {
  rippleX: MotionValue<number>;
  rippleY: MotionValue<number>;
  rippleScale: MotionValue<number>;
  rippleOpacity: MotionValue<number>;
  rippleWillChange: MotionValue<RippleWillChange>;
  onPointerDown: (e: ReactPointerEvent<HTMLElement>, owner: TabValue) => void;
  clearIfNotOwner: (owner: TabValue) => void;
}

export interface TabsContextValue {
  state: {
    variant: TabVariant;
    orientation: TabOrientation;
    isMobileNav: boolean;
    isTouchDevice: boolean;
    roundedClass: string;
    highlightClassName: string;
    highlightStyle: CSSProperties;
    role: string | null;
    prefersReducedMotion: boolean;
    disableAnimation: boolean;
  };
  actions: {
    registerTab: TabsPhysicsController["registerTab"];
    registerTabElement?: (val: TabValue, el: HTMLButtonElement | null) => void;
    pressTab: TabsPhysicsController["pressTab"];
    releaseTab: TabsPhysicsController["releaseTab"];
    cancelTabPress: TabsPhysicsController["cancelTabPress"];
    leaveTab: TabsPhysicsController["leaveTab"];
    hoverTab: TabsPhysicsController["hoverTab"];
    selectTab: TabsPhysicsController["selectTab"];
    notifyLayoutComplete: TabsPhysicsController["notifyLayoutComplete"];
    onChange?: (value: TabValue) => void;
  };
  meta: {
    store: ReadonlyTabsStore;
    layoutId: string;
    scaleX: MotionValue<number>;
    scaleY: MotionValue<number>;
    ripple: TabSharedRipple | null;
  };
}

export const TabsContext = createContext<TabsContextValue | null>(null);

/**
 * Reads shared state, actions, and motion metadata from the nearest TabsProvider.
 */
export function useTabsContext(): TabsContextValue {
  const context = use(TabsContext);
  if (!context) {
    throw new Error("Tab must be used within a Tabs component");
  }
  return context;
}

export interface TabsShellController {
  controller: TabsPhysicsController;
  containerRef: RefObject<HTMLDivElement | null>;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  isMobileNav: boolean;
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  disableAnimation: boolean;
}

interface UseTabsShellControllerOptions {
  value: TabValue;
  layoutId: string;
  orientation: TabOrientation;
  disableAnimation?: boolean;
}

/**
 * Creates and synchronizes the tabs physics store, motion values, and lifecycle state.
 */
export function useTabsShellController({
  value,
  layoutId,
  orientation,
  disableAnimation = false,
}: Readonly<UseTabsShellControllerOptions>): TabsShellController {
  const isMobile = useIsMobile();
  const isTouchDevice = useIsTouchDevice();
  const prefersReducedMotion = usePrefersReducedMotion();
  const effectiveReducedMotion = prefersReducedMotion || disableAnimation;

  const isMobileNav = Boolean(layoutId?.includes("mobile") || isMobile);

  const [controller] = useState(() =>
    createTabsController({
      initialValue: value,
      orientation,
      isMobileNav,
      prefersReducedMotion: effectiveReducedMotion,
      isTouchDevice,
    }),
  );

  useLayoutEffect(() => {
    controller.configure({
      orientation,
      isMobileNav,
      prefersReducedMotion: effectiveReducedMotion,
      isTouchDevice,
    });
  }, [
    controller,
    orientation,
    isMobileNav,
    effectiveReducedMotion,
    isTouchDevice,
  ]);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const scaleX = useMotionValue(1);
  const scaleY = useMotionValue(1);

  useLayoutEffect(() => {
    controller.activate();
    return () => {
      controller.destroy();
      scaleX.stop();
      scaleY.stop();
    };
  }, [controller, scaleX, scaleY]);

  useLayoutEffect(() => {
    controller.setActiveValue(value);
  }, [controller, value]);

  return {
    controller,
    containerRef,
    scaleX,
    scaleY,
    isMobileNav,
    isTouchDevice,
    prefersReducedMotion,
    disableAnimation,
  };
}

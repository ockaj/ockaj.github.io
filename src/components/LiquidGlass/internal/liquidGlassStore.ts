import { createStore, type StoreApi } from "zustand/vanilla";
import type { TabOrientation } from "./types";
import {
  FLIGHT_SETTLE_MS,
  LANDING_PULSE_MS,
  TRAVEL_IMPULSE_MS,
  computeTabSnapshotFromSlice,
  computeTabStateMask,
  selectPillTargetValue,
  selectTabSnapshotSlice,
  shouldShowTabHighlight,
  type TabGeometry,
  type TabRenderSnapshot,
  type TabsPhysicsState,
  type TabValue,
} from "./tabScaleMath";

interface TabsControllerConfig {
  orientation?: TabOrientation;
  isMobileNav?: boolean;
  prefersReducedMotion?: boolean;
  isTouchDevice?: boolean;
}

interface TabsControllerOptions extends TabsControllerConfig {
  initialValue: TabValue;
}

export type ReadonlyTabsStore = Pick<
  StoreApi<TabsPhysicsState>,
  "getState" | "subscribe" | "getInitialState"
>;

export interface TabsPhysicsController {
  store: StoreApi<TabsPhysicsState>;
  registerTab: (val: TabValue) => () => void;
  configure: (config: TabsControllerConfig) => void;
  activate: () => void;
  destroy: () => void;

  getPillTargetValue: () => TabValue;

  setActiveValue: (val: TabValue) => void;
  hoverTab: (val: TabValue | null) => void;
  selectTab: (val: TabValue) => void;
  pressTab: (val: TabValue, pointerType?: string) => void;
  releaseTab: (val: TabValue, pointerType?: string) => void;
  cancelTabPress: () => void;
  leaveTab: (val: TabValue) => void;
  leaveTabs: () => void;
  recordPointerMove: (clientX: number, clientY: number, nowMs: number) => void;
  notifyLayoutComplete: () => void;

  canGrabTab: (
    val: TabValue,
    isLiveHit: boolean,
    pointerType?: string,
  ) => boolean;
  startDrag: (initialPreview: TabValue | null) => void;
  setDragPreview: (val: TabValue | null) => void;
  commitDrag: (val: TabValue, explicitDistance?: number) => void;
  cancelDrag: () => void;
  setPillAnimating: (animating: boolean) => void;
  setTabGeometries: (tabs: TabGeometry[]) => void;
  getTabGeometries: () => readonly TabGeometry[];
  getTabGeometry: (val: TabValue) => TabGeometry | undefined;

  getTabStateMaskFromState: (state: TabsPhysicsState, val: TabValue) => number;
  getTabSnapshot: (
    val: TabValue,
    dimensions: { width: number; height: number },
  ) => TabRenderSnapshot;
}

export function createTabsController({
  initialValue,
  orientation: initialOrientation = "horizontal",
  isMobileNav: initialIsMobileNav = false,
  prefersReducedMotion: initialReducedMotion = false,
  isTouchDevice: initialIsTouchDevice = false,
}: TabsControllerOptions): TabsPhysicsController {
  const store = createStore<TabsPhysicsState>(() => ({
    activeValue: initialValue,
    activeDistance: 0,
    activePhase: "idle",
    hoveredValue: null,
    hoverDistance: 0,
    hoverMoving: false,
    hoverVelocity: 0,
    pressedValue: null,
    isDragging: false,
    dragPreviewValue: null,
    isPillAnimating: false,
    tabCount: 0,
  }));

  let orientation: TabOrientation = initialOrientation;
  let isMobileNav = initialIsMobileNav;
  let prefersReducedMotion = initialReducedMotion;
  let isTouchDevice = initialIsTouchDevice;

  const tabOrder: TabValue[] = [];
  const tabIndexByValue = new Map<TabValue, number>();
  let tabGeometries: TabGeometry[] = [];
  let tabGeometryByValue = new Map<TabValue, TabGeometry>();
  let destroyed = false;
  let suppressHoverUntilMouseMove = false;

  let mouseVelocity = 0;
  const lastMousePos = { x: 0, y: 0, time: 0 };
  let hasLastMousePos = false;

  let flightTimer: ReturnType<typeof setTimeout> | null = null;
  let landingTimer: ReturnType<typeof setTimeout> | null = null;
  let hoverTimer: ReturnType<typeof setTimeout> | null = null;

  const updateState = (
    updater:
      | Partial<TabsPhysicsState>
      | ((
          state: TabsPhysicsState,
        ) => TabsPhysicsState | Partial<TabsPhysicsState>),
  ) => {
    if (destroyed) return;
    store.setState(updater);
  };

  const clearActiveTimers = () => {
    if (flightTimer) {
      clearTimeout(flightTimer);
      flightTimer = null;
    }
    if (landingTimer) {
      clearTimeout(landingTimer);
      landingTimer = null;
    }
  };

  const clearHoverTimer = () => {
    if (hoverTimer) {
      clearTimeout(hoverTimer);
      hoverTimer = null;
    }
  };

  const getTabDistance = (
    from: TabValue | null,
    to: TabValue | null,
  ): number => {
    if (from === null || to === null || from === to) return 0;
    const fromIdx = tabIndexByValue.get(from);
    const toIdx = tabIndexByValue.get(to);
    return fromIdx !== undefined && toIdx !== undefined
      ? Math.abs(toIdx - fromIdx)
      : 1;
  };

  const completeFlight = () => {
    clearActiveTimers();
    updateState((state) =>
      state.activePhase === "idle"
        ? state
        : { activePhase: "idle", activeDistance: 0, tabCount: 0 },
    );
  };

  const beginLanding = () => {
    if (flightTimer) {
      clearTimeout(flightTimer);
      flightTimer = null;
    }
    if (destroyed || store.getState().activePhase !== "flight") return;
    updateState({ activePhase: "landing", activeDistance: 0, tabCount: 0 });
    if (landingTimer) {
      clearTimeout(landingTimer);
    }
    landingTimer = setTimeout(() => {
      landingTimer = null;
      completeFlight();
    }, LANDING_PULSE_MS);
  };

  const startHoverImpulse = () => {
    if (hoverTimer) clearTimeout(hoverTimer);
    hoverTimer = setTimeout(() => {
      hoverTimer = null;
      updateState((state) =>
        state.hoverMoving ? { hoverMoving: false, hoverVelocity: 0 } : state,
      );
    }, TRAVEL_IMPULSE_MS);
  };

  const computeHoverPatch = (
    state: TabsPhysicsState,
    val: TabValue | null,
    distance: number,
  ): Partial<TabsPhysicsState> | null => {
    if (val === null) {
      clearHoverTimer();
      if (
        state.hoveredValue === null &&
        state.hoverDistance === 0 &&
        !state.hoverMoving &&
        state.hoverVelocity === 0
      ) {
        return null;
      }
      return {
        hoveredValue: null,
        hoverDistance: 0,
        hoverMoving: false,
        hoverVelocity: 0,
      };
    }

    if (state.hoveredValue === val) {
      if (distance === 0 && state.hoverMoving) {
        clearHoverTimer();
        return { hoverDistance: 0, hoverMoving: false, hoverVelocity: 0 };
      }
      return null;
    }

    if (distance > 0) {
      startHoverImpulse();
      return {
        hoveredValue: val,
        hoverDistance: distance,
        hoverMoving: true,
        hoverVelocity: mouseVelocity,
        tabCount: tabOrder.length,
      };
    }

    clearHoverTimer();
    return {
      hoveredValue: val,
      hoverDistance: distance,
      hoverMoving: false,
      hoverVelocity: 0,
    };
  };

  return {
    store,

    registerTab: (val) => {
      if (!tabIndexByValue.has(val)) {
        tabIndexByValue.set(val, tabOrder.length);
        tabOrder.push(val);
      }
      return () => {
        const idx = tabIndexByValue.get(val);
        if (idx !== undefined) {
          tabOrder.splice(idx, 1);
          tabIndexByValue.delete(val);
          for (let i = idx; i < tabOrder.length; i++) {
            tabIndexByValue.set(tabOrder[i], i);
          }
        }
      };
    },

    configure: (next) => {
      if (next.orientation !== undefined) orientation = next.orientation;
      if (next.isMobileNav !== undefined) isMobileNav = next.isMobileNav;
      if (next.prefersReducedMotion !== undefined) {
        prefersReducedMotion = next.prefersReducedMotion;
      }
      if (next.isTouchDevice !== undefined) isTouchDevice = next.isTouchDevice;
    },

    activate: () => {
      if (!destroyed) return;
      destroyed = false;
      clearActiveTimers();
      clearHoverTimer();
      suppressHoverUntilMouseMove = false;
      mouseVelocity = 0;
      hasLastMousePos = false;
      updateState((state) => {
        if (
          state.activePhase === "idle" &&
          state.activeDistance === 0 &&
          state.hoveredValue === null &&
          state.hoverDistance === 0 &&
          !state.hoverMoving &&
          state.hoverVelocity === 0 &&
          state.pressedValue === null &&
          !state.isDragging &&
          state.dragPreviewValue === null &&
          !state.isPillAnimating &&
          state.tabCount === 0
        ) {
          return state;
        }
        return {
          activePhase: "idle",
          activeDistance: 0,
          hoveredValue: null,
          hoverDistance: 0,
          hoverMoving: false,
          hoverVelocity: 0,
          pressedValue: null,
          isDragging: false,
          dragPreviewValue: null,
          isPillAnimating: false,
          tabCount: 0,
        };
      });
    },

    destroy: () => {
      destroyed = true;
      clearActiveTimers();
      clearHoverTimer();
      suppressHoverUntilMouseMove = false;
      mouseVelocity = 0;
      hasLastMousePos = false;
    },

    getPillTargetValue: () =>
      selectPillTargetValue(store.getState(), isTouchDevice),

    setActiveValue: (val) => {
      if (destroyed) return;
      const state = store.getState();
      if (state.activeValue === val) return;

      clearActiveTimers();
      const hoverPatch = computeHoverPatch(state, null, 0);
      const distance = prefersReducedMotion
        ? 0
        : getTabDistance(state.activeValue, val);

      if (distance > 0) {
        flightTimer = setTimeout(() => {
          flightTimer = null;
          beginLanding();
        }, FLIGHT_SETTLE_MS);
      }

      updateState({
        ...hoverPatch,
        activeValue: val,
        activeDistance: distance > 0 ? distance : 0,
        activePhase: distance > 0 ? "flight" : "idle",
        tabCount: distance > 0 ? tabOrder.length : 0,
      });
    },

    hoverTab: (val) => {
      if (destroyed) return;
      if (store.getState().isDragging) return;
      if (val === null) {
        updateState((state) => computeHoverPatch(state, null, 0) ?? state);
        return;
      }
      if (suppressHoverUntilMouseMove) return;
      if (isTouchDevice) return;
      updateState((state) => {
        if (state.hoveredValue === val) return state;
        const currentAnchor = state.hoveredValue ?? state.activeValue;
        const distance = getTabDistance(currentAnchor, val);
        return computeHoverPatch(state, val, distance) ?? state;
      });
    },

    selectTab: (val) => {
      if (destroyed) return;
      updateState((state) => {
        if (state.hoveredValue !== val) return state;
        const targetHover = state.activeValue === val ? null : val;
        return computeHoverPatch(state, targetHover, 0) ?? state;
      });
    },

    pressTab: (val, pointerType) => {
      if (destroyed) return;
      const isTouch = isTouchDevice || pointerType === "touch";
      updateState((state) => {
        const hoverPatch = !isTouch ? computeHoverPatch(state, val, 0) : null;
        if (state.pressedValue === val) {
          return hoverPatch ?? state;
        }
        return { ...hoverPatch, pressedValue: val };
      });
    },

    releaseTab: (val, pointerType) => {
      if (destroyed) return;
      const isTouch = isTouchDevice || pointerType === "touch";
      updateState((state) => {
        const wasPressed = state.pressedValue === val;
        const hoverPatch =
          isTouch && state.hoveredValue !== null
            ? computeHoverPatch(state, null, 0)
            : null;
        if (!wasPressed && !hoverPatch) return state;
        return {
          ...hoverPatch,
          ...(wasPressed ? { pressedValue: null } : {}),
        };
      });
    },

    cancelTabPress: () => {
      if (destroyed) return;
      updateState((state) => {
        if (state.isDragging) return state;
        const hadState =
          state.pressedValue !== null ||
          state.hoveredValue !== null ||
          state.hoverMoving;
        if (!hadState) return state;
        const hoverPatch = computeHoverPatch(state, null, 0);
        return {
          ...hoverPatch,
          pressedValue: null,
        };
      });
    },

    leaveTab: (val) => {
      if (destroyed) return;
      updateState((state) =>
        !state.isDragging && state.pressedValue === val
          ? { pressedValue: null }
          : state,
      );
    },

    leaveTabs: () => {
      if (destroyed) return;
      if (store.getState().isDragging) return;
      suppressHoverUntilMouseMove = false;
      mouseVelocity = 0;
      hasLastMousePos = false;
      updateState((state) =>
        state.hoveredValue !== null
          ? (computeHoverPatch(state, null, 0) ?? state)
          : state,
      );
    },

    recordPointerMove: (clientX, clientY, nowMs) => {
      if (destroyed) return;
      suppressHoverUntilMouseMove = false;
      if (prefersReducedMotion || isTouchDevice) return;
      if (!hasLastMousePos) {
        lastMousePos.x = clientX;
        lastMousePos.y = clientY;
        lastMousePos.time = nowMs;
        hasLastMousePos = true;
        return;
      }
      const dt = nowMs - lastMousePos.time;
      if (dt >= 200) {
        mouseVelocity = 0;
        lastMousePos.x = clientX;
        lastMousePos.y = clientY;
        lastMousePos.time = nowMs;
        return;
      }
      if (dt > 8) {
        const dx = clientX - lastMousePos.x;
        const dy = clientY - lastMousePos.y;
        const instantVelocity = (Math.hypot(dx, dy) / dt) * 1000;
        mouseVelocity = 0.7 * instantVelocity + 0.3 * mouseVelocity;
        lastMousePos.x = clientX;
        lastMousePos.y = clientY;
        lastMousePos.time = nowMs;
      }
    },

    notifyLayoutComplete: () => {
      if (destroyed) return;
      if (store.getState().activePhase === "flight") {
        beginLanding();
      }
    },

    canGrabTab: (val, isLiveHit, pointerType) => {
      if (destroyed) return false;
      if (isLiveHit) return true;
      const state = store.getState();
      const isTouch = isTouchDevice || pointerType === "touch";
      return shouldShowTabHighlight(
        state.activeValue === val,
        !isTouch && state.hoveredValue === val,
        state.hoveredValue,
        isTouch,
      );
    },

    startDrag: (initialPreview) => {
      if (destroyed) return;
      clearActiveTimers();
      clearHoverTimer();
      updateState({
        isDragging: true,
        dragPreviewValue: initialPreview,
        hoveredValue: null,
        hoverDistance: 0,
        hoverMoving: false,
        hoverVelocity: 0,
        activePhase: "idle",
        activeDistance: 0,
        tabCount: 0,
      });
    },

    setDragPreview: (val) => {
      if (destroyed) return;
      updateState((state) => {
        if (!state.isDragging || state.dragPreviewValue === val) return state;
        return { dragPreviewValue: val };
      });
    },

    commitDrag: (val, explicitDistance) => {
      if (destroyed) return;
      clearActiveTimers();
      clearHoverTimer();
      suppressHoverUntilMouseMove = true;
      const state = store.getState();
      const distance = prefersReducedMotion
        ? 0
        : (explicitDistance ?? getTabDistance(state.activeValue, val));

      if (distance > 0) {
        flightTimer = setTimeout(() => {
          flightTimer = null;
          beginLanding();
        }, FLIGHT_SETTLE_MS);
      }

      updateState({
        isDragging: false,
        dragPreviewValue: null,
        pressedValue: null,
        hoveredValue: null,
        hoverDistance: 0,
        hoverMoving: false,
        hoverVelocity: 0,
        activeValue: val,
        activeDistance: distance > 0 ? distance : 0,
        activePhase: distance > 0 ? "flight" : "idle",
        tabCount: distance > 0 ? tabOrder.length : 0,
      });
    },

    cancelDrag: () => {
      if (destroyed) return;
      clearHoverTimer();
      updateState((state) => {
        if (
          !state.isDragging &&
          state.dragPreviewValue === null &&
          state.pressedValue === null
        ) {
          return state;
        }
        return {
          isDragging: false,
          dragPreviewValue: null,
          pressedValue: null,
          hoveredValue: null,
          hoverDistance: 0,
          hoverMoving: false,
          hoverVelocity: 0,
        };
      });
    },

    setPillAnimating: (animating) => {
      if (destroyed) return;
      updateState((state) =>
        state.isPillAnimating === animating
          ? state
          : { isPillAnimating: animating },
      );
    },

    setTabGeometries: (tabs) => {
      tabGeometries = tabs;
      const nextByValue = new Map<TabValue, TabGeometry>();
      for (const tab of tabs) {
        nextByValue.set(tab.value, tab);
      }
      tabGeometryByValue = nextByValue;
    },

    getTabGeometries: () => tabGeometries,

    getTabGeometry: (val) => tabGeometryByValue.get(val),

    getTabStateMaskFromState: (state, val) =>
      computeTabStateMask(state, val, isTouchDevice),

    getTabSnapshot: (val, dimensions) =>
      computeTabSnapshotFromSlice(
        selectTabSnapshotSlice(store.getState(), val, isTouchDevice),
        dimensions,
        { orientation, isMobileNav, prefersReducedMotion },
      ),
  };
}

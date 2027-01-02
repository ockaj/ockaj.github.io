import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { SPRING } from "../../../utils/springConfig";
import {
  computeConcentricBorderRadius,
  computeOuterHighlightStyle,
  resolveBaseRadius,
  resolveBaseRadiusPx,
} from "../internal/liquidGlassUtils";
import { createTabsController } from "../internal/liquidGlassStore";
import {
  computeVelocityScales,
  computeDragVelocityScaleX,
  DRAGGABLE_TAB_ACTIVE_BIT,
  DRAGGABLE_TAB_LABEL_ACTIVE_BIT,
  DRAGGABLE_TAB_LABEL_PREVIEW_BIT,
  DRAGGABLE_TAB_TOUCH_DRAG_BIT,
  selectDraggableTabMask,
  selectHighlightSnapshotSlice,
  REF_VELOCITY,
  SETTLE_SPRING,
  FLIGHT_SETTLE_MS,
  LANDING_PULSE_MS,
  TRAVEL_IMPULSE_MS,
  type TabGeometry,
} from "../internal/tabScaleMath";
import {
  areTabsUniformSize,
  computeDragVelocityScaleY,
  measureElementBoxInContainer,
  projectMomentum,
  clampPillCenterForEdgePull,
  clampPillScaleXForTrack,
  interpolateTabField,
  resolveNearestTab,
  createVelocitySampler,
  DECELERATION_RATE,
  DRAG_THRESHOLD_PX,
} from "../internal/tabDragPhysics";

describe("LiquidGlassTabs Physics Controller & Anisotropic Dynamics", () => {
  const dimensions = { width: 120, height: 36 };

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  describe("TabsPhysicsController flight, hover, press, and landing lifecycle", () => {
    it("initializes in idle phase with resting 1.0 scale on the active tab", () => {
      const controller = createTabsController({ initialValue: "home" });
      controller.registerTab("home");
      controller.registerTab("work");

      const initial = controller.store.getState();
      expect(initial.activeValue).toBe("home");
      expect(initial.activePhase).toBe("idle");
      expect(initial.activeDistance).toBe(0);

      const homeSnap = controller.getTabSnapshot("home", dimensions);
      expect(homeSnap.isActive).toBe(true);
      expect(homeSnap.showHighlight).toBe(true);
      expect(homeSnap.targetScaleX).toBe(1);
      expect(homeSnap.targetScaleY).toBe(1);
      expect(homeSnap.scaleSpring).toBe(SETTLE_SPRING);

      const workSnap = controller.getTabSnapshot("work", dimensions);
      expect(workSnap.isActive).toBe(false);
      expect(workSnap.showHighlight).toBe(false);
      expect(controller.getTabStateMaskFromState(initial, "work")).toBe(0);
      expect(
        controller.getTabStateMaskFromState(
          controller.store.getInitialState(),
          "home",
        ),
      ).toBeGreaterThan(0);
      expect(
        controller.getTabStateMaskFromState(
          controller.store.getInitialState(),
          "work",
        ),
      ).toBe(0);

      controller.destroy();
    });

    it("transitions flight -> landing -> idle and scales stretch with tab hop distance", () => {
      const controller = createTabsController({ initialValue: "t1" });
      for (const id of ["t1", "t2", "t3", "t4", "t5"]) {
        controller.registerTab(id);
      }

      let notifications = 0;
      controller.store.subscribe(() => {
        notifications++;
      });

      // 1-tab hop (t1 -> t2)
      controller.setActiveValue("t2");
      expect(controller.store.getState().activePhase).toBe("flight");
      expect(controller.store.getState().activeDistance).toBe(1);
      expect(notifications).toBe(1);

      const hop1 = controller.getTabSnapshot("t2", dimensions);
      expect(hop1.isNavbarActive).toBe(true);
      expect(hop1.targetScaleX).toBeGreaterThan(1);
      expect(hop1.targetScaleY).toBeGreaterThan(1);
      expect(hop1.scaleSpring).toBe(SPRING.glassScale);

      // 3-tab hop (t2 -> t5) stretches wider along X than 1-tab hop
      controller.setActiveValue("t5");
      expect(controller.store.getState().activeDistance).toBe(3);
      const hop3 = controller.getTabSnapshot("t5", dimensions);
      expect(hop3.targetScaleX).toBeGreaterThan(hop1.targetScaleX);

      // Flight timer transitions to landing bloom (hover geometry with SETTLE_SPRING)
      vi.advanceTimersByTime(FLIGHT_SETTLE_MS);
      expect(controller.store.getState().activePhase).toBe("landing");
      expect(controller.store.getState().activeDistance).toBe(0);

      const landingSnap = controller.getTabSnapshot("t5", dimensions);
      expect(landingSnap.isNavbarActive).toBe(true);
      expect(landingSnap.targetScaleX).toBeCloseTo(1 + 5 / 120, 4);
      expect(landingSnap.targetScaleY).toBeCloseTo(1 + 5 / 36, 4);
      expect(landingSnap.scaleSpring).toBe(SETTLE_SPRING);

      // Landing dwell settles to resting 1.0 idle state
      vi.advanceTimersByTime(LANDING_PULSE_MS);
      expect(controller.store.getState().activePhase).toBe("idle");
      const settledSnap = controller.getTabSnapshot("t5", dimensions);
      expect(settledSnap.isNavbarActive).toBe(false);
      expect(settledSnap.targetScaleX).toBe(1);
      expect(settledSnap.targetScaleY).toBe(1);
      expect(settledSnap.scaleSpring).toBe(SETTLE_SPRING);

      controller.destroy();
    });

    it("stretches vertical tabs along Y during flight and hover glide", () => {
      const controller = createTabsController({
        initialValue: "v1",
        orientation: "vertical",
      });
      for (const id of ["v1", "v2", "v3", "v4"]) {
        controller.registerTab(id);
      }

      controller.hoverTab("v1");
      const hoverIdle = controller.getTabSnapshot("v1", dimensions);

      controller.hoverTab("v3");
      const hoverGlide = controller.getTabSnapshot("v3", dimensions);
      expect(hoverGlide.targetScaleY).toBeGreaterThan(hoverIdle.targetScaleY);
      expect(hoverGlide.targetScaleX).toBeLessThan(hoverIdle.targetScaleX);

      controller.destroy();
    });

    it("dampens stretch for binary 2-tab toggles compared to multi-tab bars", () => {
      const binary = createTabsController({
        initialValue: "a",
      });
      binary.registerTab("a");
      binary.registerTab("b");

      const multi = createTabsController({
        initialValue: "a",
      });
      for (const id of ["a", "b", "c", "d"]) {
        multi.registerTab(id);
      }

      binary.setActiveValue("b");
      multi.setActiveValue("b");

      const binarySnap = binary.getTabSnapshot("b", dimensions);
      const multiSnap = multi.getTabSnapshot("b", dimensions);
      expect(binarySnap.targetScaleX).toBeLessThan(multiSnap.targetScaleX);

      binary.destroy();
      multi.destroy();
    });

    it("drives hover-glide stretch from pointer velocity and resets on leaveTabs", () => {
      const controller = createTabsController({ initialValue: "t1" });
      for (const id of ["t1", "t2", "t3", "t4"]) {
        controller.registerTab(id);
      }

      // Record fast horizontal pointer movement (90px over 50ms = 1800 px/s)
      controller.recordPointerMove(0, 10, 100);
      controller.recordPointerMove(90, 10, 150);

      controller.hoverTab("t2");
      expect(controller.store.getState().hoverMoving).toBe(true);
      const fastGlide = controller.getTabSnapshot("t2", dimensions);
      expect(fastGlide.showHighlight).toBe(true);
      expect(fastGlide.targetScaleX).toBeGreaterThan(1 + 5 / 120);
      expect(fastGlide.targetScaleY).toBeLessThan(1 + 5 / 36);
      expect(fastGlide.scaleSpringX).toBe(SPRING.glassScale);
      expect(fastGlide.scaleSpringY).toBe(SPRING.glassScale);

      // After impulse window expires, settles to resting hover expansion with out-of-phase wobble
      vi.advanceTimersByTime(TRAVEL_IMPULSE_MS);
      expect(controller.store.getState().hoverMoving).toBe(false);
      const restingHover = controller.getTabSnapshot("t2", dimensions);
      expect(restingHover.targetScaleX).toBeCloseTo(1 + 5 / 120, 4);
      expect(restingHover.targetScaleY).toBeCloseTo(1 + 5 / 36, 4);
      expect(restingHover.scaleSpringX).toBe(SPRING.glassHoverX);
      expect(restingHover.scaleSpringY).toBe(SPRING.glassHoverY);

      // Leaving tabs container resets velocity and returns highlight to active tab t1
      controller.leaveTabs();
      expect(controller.store.getState().hoveredValue).toBeNull();
      expect(controller.getTabSnapshot("t1", dimensions).showHighlight).toBe(
        true,
      );
      expect(controller.getTabSnapshot("t2", dimensions).showHighlight).toBe(
        false,
      );

      // Re-hovering t2 without new pointer movement uses reset 0 velocity (distance stretch, not 1800px/s)
      controller.hoverTab("t2");
      const zeroVelHover = controller.getTabSnapshot("t2", dimensions);
      expect(zeroVelHover.targetScaleX).toBeLessThan(fastGlide.targetScaleX);

      controller.destroy();
    });

    it("applies even 4-sided press expansion without squish and handles touch release", () => {
      const desktop = createTabsController({ initialValue: "t1" });
      desktop.registerTab("t1");
      desktop.registerTab("t2");

      desktop.pressTab("t2", "mouse");
      expect(desktop.store.getState().pressedValue).toBe("t2");
      const pressedDesktop = desktop.getTabSnapshot("t2", dimensions);
      expect(pressedDesktop.targetScaleX).toBeGreaterThan(1);
      expect(pressedDesktop.targetScaleY).toBeGreaterThan(1);
      expect(pressedDesktop.willChange).toBe(true);

      desktop.releaseTab("t2", "mouse");
      expect(desktop.store.getState().pressedValue).toBeNull();

      // Mobile / touch press and release
      const mobile = createTabsController({
        initialValue: "t1",
        isMobileNav: true,
        isTouchDevice: true,
      });
      mobile.registerTab("t1");
      mobile.registerTab("t2");

      mobile.pressTab("t1", "touch");
      const pressedMobile = mobile.getTabSnapshot("t1", dimensions);
      expect(pressedMobile.isNavbarActive).toBe(true);
      expect(pressedMobile.targetScaleX).toBeGreaterThan(1);
      expect(pressedMobile.targetScaleY).toBeGreaterThan(1);
      expect(pressedMobile.targetScaleX).toBeLessThan(
        pressedDesktop.targetScaleX,
      );

      mobile.releaseTab("t1", "touch");
      expect(mobile.store.getState().hoveredValue).toBeNull();
      expect(mobile.store.getState().pressedValue).toBeNull();
      expect(mobile.getTabSnapshot("t1", dimensions).isNavbarActive).toBe(
        false,
      );

      desktop.destroy();
      mobile.destroy();
    });

    it("supports early notifyLayoutComplete, landing completion, cancelTabPress, and unregistering tabs", () => {
      const controller = createTabsController({ initialValue: "t1" });
      const unregisterT1 = controller.registerTab("t1");
      const unregisterT2 = controller.registerTab("t2");
      const unregisterT3 = controller.registerTab("t3");

      controller.setActiveValue("t3");
      expect(controller.store.getState().activePhase).toBe("flight");
      expect(controller.store.getState().activeDistance).toBe(2);

      // Layout completes early at 60ms -> transitions to landing
      vi.advanceTimersByTime(60);
      controller.notifyLayoutComplete();
      expect(controller.store.getState().activePhase).toBe("landing");

      // Landing pulse timer settles to idle
      vi.advanceTimersByTime(LANDING_PULSE_MS);
      expect(controller.store.getState().activePhase).toBe("idle");

      // Cancel press clears both press and hover
      controller.pressTab("t2", "mouse");
      controller.cancelTabPress();
      expect(controller.store.getState().hoveredValue).toBeNull();
      expect(controller.store.getState().pressedValue).toBeNull();

      // Unregistering middle tab t2 reduces hop distance between t3 and t1 from 2 to 1
      unregisterT2();
      controller.setActiveValue("t1");
      expect(controller.store.getState().activeDistance).toBe(1);

      unregisterT1();
      unregisterT3();
      controller.destroy();
    });

    it("suppresses all scale expansion when prefersReducedMotion is enabled", () => {
      const controller = createTabsController({
        initialValue: "t1",
        prefersReducedMotion: true,
      });
      controller.registerTab("t1");
      controller.registerTab("t2");

      controller.setActiveValue("t2");
      const snap = controller.getTabSnapshot("t2", dimensions);
      expect(snap.targetScaleX).toBe(1);
      expect(snap.targetScaleY).toBe(1);

      controller.pressTab("t2", "mouse");
      const pressedSnap = controller.getTabSnapshot("t2", dimensions);
      expect(pressedSnap.targetScaleX).toBe(1);
      expect(pressedSnap.targetScaleY).toBe(1);

      controller.destroy();
    });

    it("exposes a Zustand store with consistent state selectors and skips no-op notifications", () => {
      const controller = createTabsController({ initialValue: "t1" });
      controller.registerTab("t1");
      controller.registerTab("t2");

      let notifications = 0;
      const unsubscribe = controller.store.subscribe(() => {
        notifications++;
      });

      expect(
        controller.getTabStateMaskFromState(
          controller.store.getInitialState(),
          "t1",
        ),
      ).toBe(
        controller.getTabStateMaskFromState(controller.store.getState(), "t1"),
      );
      expect(
        controller.getTabStateMaskFromState(
          controller.store.getInitialState(),
          "t2",
        ),
      ).toBe(0);

      // No-op operations must not notify subscribers
      controller.setActiveValue("t1");
      controller.leaveTabs();
      controller.hoverTab(null);
      expect(notifications).toBe(0);

      // Hovering t2 starts impulse; re-hovering same tab during or after impulse is a no-op
      controller.hoverTab("t2");
      expect(notifications).toBe(1);
      controller.hoverTab("t2");
      expect(notifications).toBe(1);
      vi.advanceTimersByTime(TRAVEL_IMPULSE_MS);
      expect(notifications).toBe(2);
      controller.hoverTab("t2");
      expect(notifications).toBe(2);
      expect(controller.store.getState().hoveredValue).toBe("t2");

      unsubscribe();
      controller.destroy();
    });

    it("prevents pending timers and late mutations after destroy()", () => {
      const controller = createTabsController({ initialValue: "t1" });
      controller.registerTab("t1");
      controller.registerTab("t2");

      let notifications = 0;
      controller.store.subscribe(() => {
        notifications++;
      });

      controller.setActiveValue("t2");
      expect(notifications).toBe(1);
      expect(controller.store.getState().activePhase).toBe("flight");

      controller.destroy();
      vi.advanceTimersByTime(FLIGHT_SETTLE_MS + LANDING_PULSE_MS);

      controller.hoverTab("t1");
      controller.pressTab("t1", "mouse");
      expect(notifications).toBe(1);
      expect(controller.store.getState().activePhase).toBe("flight");
      expect(controller.store.getState().hoveredValue).toBeNull();
    });

    it("reactivates cleanly after idle destroy() with zero notifications and restores mutations", () => {
      const controller = createTabsController({ initialValue: "t1" });
      controller.registerTab("t1");
      controller.registerTab("t2");

      let notifications = 0;
      controller.store.subscribe(() => {
        notifications++;
      });

      controller.destroy();

      // Pointer moves while destroyed are ignored
      controller.recordPointerMove(0, 10, 100);
      controller.recordPointerMove(90, 10, 150);

      // Re-activating from idle emits 0 notifications
      controller.activate();
      expect(notifications).toBe(0);
      expect(controller.store.getState().activeValue).toBe("t1");
      expect(controller.store.getState().activePhase).toBe("idle");

      // Subsequent mutations work normally
      controller.hoverTab("t2");
      expect(notifications).toBe(1);
      expect(controller.store.getState().hoveredValue).toBe("t2");

      controller.setActiveValue("t2");
      expect(notifications).toBe(2);
      expect(controller.store.getState().activeValue).toBe("t2");
      expect(controller.store.getState().activePhase).toBe("flight");

      vi.advanceTimersByTime(FLIGHT_SETTLE_MS + LANDING_PULSE_MS);
      expect(controller.store.getState().activePhase).toBe("idle");

      controller.destroy();
    });

    it("resets transient fields while preserving activeValue on mid-interaction destroy() -> activate()", () => {
      const controller = createTabsController({ initialValue: "t1" });
      for (const id of ["t1", "t2", "t3"]) {
        controller.registerTab(id);
      }

      controller.recordPointerMove(0, 10, 100);
      controller.recordPointerMove(90, 10, 150);

      controller.setActiveValue("t2");
      controller.hoverTab("t3");
      controller.pressTab("t3", "mouse");

      expect(controller.store.getState().activeValue).toBe("t2");
      expect(controller.store.getState().activePhase).toBe("flight");
      expect(controller.store.getState().activeDistance).toBe(1);
      expect(controller.store.getState().hoveredValue).toBe("t3");
      expect(controller.store.getState().pressedValue).toBe("t3");

      let notifications = 0;
      controller.store.subscribe(() => {
        notifications++;
      });

      controller.destroy();

      controller.activate();
      expect(notifications).toBe(1);
      const resetState = controller.store.getState();
      expect(resetState.activeValue).toBe("t2");
      expect(resetState.activePhase).toBe("idle");
      expect(resetState.activeDistance).toBe(0);
      expect(resetState.hoveredValue).toBeNull();
      expect(resetState.hoverDistance).toBe(0);
      expect(resetState.hoverMoving).toBe(false);
      expect(resetState.pressedValue).toBeNull();

      // Subsequent interactions work after mid-interaction reactivation
      controller.setActiveValue("t3");
      expect(controller.store.getState().activeValue).toBe("t3");
      expect(controller.store.getState().activePhase).toBe("flight");

      vi.advanceTimersByTime(FLIGHT_SETTLE_MS + LANDING_PULSE_MS);
      expect(controller.store.getState().activePhase).toBe("idle");

      controller.destroy();
    });

    it("treats activate() as an idempotent no-op when already active", () => {
      const controller = createTabsController({ initialValue: "t1" });
      controller.registerTab("t1");
      controller.registerTab("t2");

      let notifications = 0;
      controller.store.subscribe(() => {
        notifications++;
      });

      controller.activate();
      expect(notifications).toBe(0);

      controller.setActiveValue("t2");
      controller.hoverTab("t1");
      expect(notifications).toBe(2);

      // Must not clear in-flight/hover state or notify when already active
      controller.activate();
      expect(notifications).toBe(2);
      expect(controller.store.getState().activePhase).toBe("flight");
      expect(controller.store.getState().hoveredValue).toBe("t1");

      vi.advanceTimersByTime(FLIGHT_SETTLE_MS);
      expect(controller.store.getState().activePhase).toBe("landing");

      controller.destroy();
    });

    it("preserves tab registration across StrictMode unregister -> re-register -> activate() order", () => {
      const controller = createTabsController({ initialValue: "t1" });
      const unreg1 = controller.registerTab("t1");
      const unreg2 = controller.registerTab("t2");
      const unreg3 = controller.registerTab("t3");

      // Simulate StrictMode unmount cleanup (children unregister, parent destroys)
      unreg1();
      unreg2();
      unreg3();
      controller.destroy();

      // Simulate StrictMode remount: children register before parent activate() runs
      const remountUnreg1 = controller.registerTab("t1");
      const remountUnreg2 = controller.registerTab("t2");
      const remountUnreg3 = controller.registerTab("t3");

      controller.activate();
      controller.setActiveValue("t3");
      expect(controller.store.getState().activePhase).toBe("flight");
      expect(controller.store.getState().activeDistance).toBe(2);

      remountUnreg1();
      remountUnreg2();
      remountUnreg3();
      controller.destroy();
    });
  });

  describe("unified pill and squircle highlight corner geometry", () => {
    it("resolves Tailwind v4 radius tokens, full pills, none, and arbitrary lengths", () => {
      expect(resolveBaseRadius("rounded-full")).toBe("9999px");
      expect(resolveBaseRadius("rounded-none")).toBe("0px");
      expect(resolveBaseRadius("rounded-xs")).toBe("var(--radius-xs)");
      expect(resolveBaseRadius("rounded-sm")).toBe("var(--radius-sm)");
      expect(resolveBaseRadius("rounded-md")).toBe("var(--radius-md)");
      expect(resolveBaseRadius("rounded-lg")).toBe("var(--radius-lg)");
      expect(resolveBaseRadius("rounded-xl")).toBe("var(--radius-xl)");
      expect(resolveBaseRadius("rounded-2xl")).toBe("var(--radius-2xl)");
      expect(resolveBaseRadius("rounded-3xl")).toBe("var(--radius-3xl)");
      expect(resolveBaseRadius("rounded-4xl")).toBe("var(--radius-4xl)");
      expect(resolveBaseRadius("rounded-[28px]")).toBe("28px");
      expect(resolveBaseRadius("rounded-[0.625rem]")).toBe("0.625rem");
    });

    it("follows last-token cascade, ignores responsive variants, and falls back safely", () => {
      expect(resolveBaseRadius("rounded-xl rounded-lg")).toBe(
        "var(--radius-lg)",
      );
      expect(resolveBaseRadius("rounded-lg md:rounded-2xl")).toBe(
        "var(--radius-lg)",
      );
      expect(resolveBaseRadius("")).toBe("var(--radius-lg)");
      expect(resolveBaseRadius("   ")).toBe("var(--radius-lg)");
      expect(resolveBaseRadius("custom-pill-class")).toBe("var(--radius-lg)");
    });

    it("computes outer highlight CSS variables with safe dimension fallbacks", () => {
      expect(computeOuterHighlightStyle("rounded-full", 140, 42, true)).toEqual(
        {
          "--base-radius": "9999px",
          "--pill-w": "140px",
          "--pill-h": "42px",
          willChange: "transform",
        },
      );

      expect(computeOuterHighlightStyle("rounded-2xl", 360, 80, false)).toEqual(
        {
          "--base-radius": "var(--radius-2xl)",
          "--pill-w": "360px",
          "--pill-h": "80px",
          willChange: "auto",
        },
      );

      expect(computeOuterHighlightStyle("rounded-lg", 0, NaN, false)).toEqual({
        "--base-radius": "var(--radius-lg)",
        "--pill-w": "120px",
        "--pill-h": "36px",
        willChange: "auto",
      });
    });

    it("computes concentric counter-scaled border-radius during drag and wall-squish", () => {
      // Rest state (scale 1, 1) preserves exact 8px corners
      expect(computeConcentricBorderRadius(8, 127.5, 32, 1, 1, 1, 1)).toBe(
        "8.00px / 8.00px",
      );

      // Mobile right-wall overdrag: scaleX compresses to 0.94 while scaleY stretches to 1.195
      // Visual corners after transform remain circular (~10.49px x 10.49px) and concentric with 12px track
      const result = computeConcentricBorderRadius(
        8,
        127.5,
        32,
        0.94,
        1.195,
        1.039,
        1.156,
      );
      const [rxRaw, ryRaw] = result.split(" / ");
      const visualX = Number.parseFloat(rxRaw) * 0.94;
      const visualY = Number.parseFloat(ryRaw) * 1.195;
      expect(visualX).toBeCloseTo(10.49, 1);
      expect(visualY).toBeCloseTo(10.49, 1);
      expect(Math.abs(visualX - visualY)).toBeLessThan(0.05);
    });

    it("resolves Tailwind rounded-* classes to numeric pixels without DOM reads", () => {
      expect(resolveBaseRadiusPx("rounded-none")).toBe(0);
      expect(resolveBaseRadiusPx("rounded-lg")).toBe(8);
      expect(resolveBaseRadiusPx("rounded-xl")).toBe(12);
      expect(resolveBaseRadiusPx("rounded-2xl")).toBe(16);
      expect(resolveBaseRadiusPx("rounded-full")).toBe(9999);
      expect(resolveBaseRadiusPx("rounded-[28px]")).toBe(28);
      expect(resolveBaseRadiusPx("rounded-[0.625rem]")).toBe(10);
      expect(resolveBaseRadiusPx("rounded-xl rounded-lg")).toBe(8);
      expect(resolveBaseRadiusPx("rounded-lg md:rounded-2xl")).toBe(8);
      expect(resolveBaseRadiusPx("unknown")).toBe(8);
    });
  });

  describe("computeVelocityScales continuous velocity chain", () => {
    const baseResting = { scaleX: 1, scaleY: 1 };
    const baseHovered = { scaleX: 1.04, scaleY: 1.14 };

    it("returns resting scale when stationary (|velocity| < 5)", () => {
      expect(computeVelocityScales(0, "horizontal", 4, baseResting)).toEqual(
        baseResting,
      );
      expect(computeVelocityScales(4.9, "horizontal", 4, baseResting)).toEqual(
        baseResting,
      );
      expect(computeVelocityScales(-3, "vertical", 4, baseHovered)).toEqual(
        baseHovered,
      );
    });

    it("stretches horizontal and vertical tabs symmetrically for positive and negative velocity", () => {
      const peakH = computeVelocityScales(
        REF_VELOCITY,
        "horizontal",
        4,
        baseResting,
      );
      const negPeakH = computeVelocityScales(
        -REF_VELOCITY,
        "horizontal",
        4,
        baseResting,
      );
      expect(peakH.scaleX).toBeGreaterThan(1);
      expect(peakH.scaleY).toBeLessThan(1);
      expect(negPeakH.scaleX).toBeCloseTo(peakH.scaleX, 4);
      expect(negPeakH.scaleY).toBeCloseTo(peakH.scaleY, 4);

      const peakV = computeVelocityScales(
        REF_VELOCITY,
        "vertical",
        4,
        baseResting,
      );
      const negPeakV = computeVelocityScales(
        -REF_VELOCITY,
        "vertical",
        4,
        baseResting,
      );
      expect(peakV.scaleY).toBeGreaterThan(1);
      expect(peakV.scaleX).toBeLessThan(1);
      expect(negPeakV.scaleY).toBeCloseTo(peakV.scaleY, 4);
      expect(negPeakV.scaleX).toBeCloseTo(peakV.scaleX, 4);
    });

    it("eliminates transverse squish for binary toggles (tabCount <= 2) and clamps extreme speeds", () => {
      const binaryHoriz = computeVelocityScales(
        REF_VELOCITY,
        "horizontal",
        2,
        baseResting,
      );
      expect(binaryHoriz.scaleX).toBeGreaterThan(1);
      expect(binaryHoriz.scaleY).toBe(1.0);

      const binaryVert = computeVelocityScales(
        REF_VELOCITY,
        "vertical",
        2,
        baseResting,
      );
      expect(binaryVert.scaleY).toBeGreaterThan(1);
      expect(binaryVert.scaleX).toBe(1.0);

      const normalPeak = computeVelocityScales(
        REF_VELOCITY,
        "horizontal",
        4,
        baseResting,
      );
      const extremePeak = computeVelocityScales(
        9000,
        "horizontal",
        4,
        baseResting,
      );
      expect(extremePeak.scaleX).toBeCloseTo(normalPeak.scaleX, 4);
      expect(extremePeak.scaleY).toBeCloseTo(normalPeak.scaleY, 4);
    });

    it("streamlines transverse expansion during hovered flight and respects reduced motion", () => {
      const horizFlight = computeVelocityScales(
        REF_VELOCITY,
        "horizontal",
        4,
        baseHovered,
      );
      expect(horizFlight.scaleX).toBeGreaterThan(baseHovered.scaleX);
      expect(horizFlight.scaleY).toBeLessThan(baseHovered.scaleY);

      const vertFlight = computeVelocityScales(
        REF_VELOCITY,
        "vertical",
        4,
        baseHovered,
      );
      expect(vertFlight.scaleY).toBeGreaterThan(baseHovered.scaleY);
      expect(vertFlight.scaleX).toBeLessThan(baseHovered.scaleX);

      expect(
        computeVelocityScales(
          REF_VELOCITY,
          "horizontal",
          4,
          baseHovered,
          REF_VELOCITY,
          true,
        ),
      ).toEqual(baseHovered);
    });
  });

  describe("Draggable Navbar Pill Physics, Momentum Projection, Rubber-Banding, & Velocity Ring Buffer", () => {
    const mockTabs: TabGeometry[] = [
      {
        value: "home",
        left: 0,
        top: 0,
        width: 200,
        height: 42,
        centerX: 100,
      },
      {
        value: "work",
        left: 204,
        top: 0,
        width: 120,
        height: 42,
        centerX: 264,
      },
      {
        value: "faq",
        left: 328,
        top: 0,
        width: 68,
        height: 42,
        centerX: 362,
      },
      {
        value: "contact",
        left: 400,
        top: 0,
        width: 92,
        height: 42,
        centerX: 446,
      },
    ];

    it("projects 0.998 exponential momentum and handles invalid inputs safely", () => {
      expect(DRAG_THRESHOLD_PX).toBe(10);
      expect(DECELERATION_RATE).toBeCloseTo(0.998, 5);
      expect(projectMomentum(1000)).toBeCloseTo(499, 2);
      expect(projectMomentum(-1000)).toBeCloseTo(-499, 2);
      expect(projectMomentum(0)).toBe(0);
      expect(projectMomentum(NaN)).toBe(0);
      expect(projectMomentum(Infinity)).toBe(0);
      expect(projectMomentum(500, 1)).toBe(0);
      expect(projectMomentum(500, 0)).toBe(0);
    });

    it("continuously interpolates width across unequal tabs and resolves nearest tab", () => {
      expect(interpolateTabField(100, mockTabs, "width", 120)).toBe(200);
      expect(interpolateTabField(182, mockTabs, "width", 120)).toBeCloseTo(
        160,
        4,
      );
      expect(interpolateTabField(264, mockTabs, "width", 120)).toBe(120);
      expect(interpolateTabField(362, mockTabs, "width", 120)).toBe(68);
      expect(interpolateTabField(0, mockTabs, "width", 120)).toBe(200);
      expect(interpolateTabField(999, mockTabs, "width", 120)).toBe(92);
      expect(interpolateTabField(100, [], "width", 120)).toBe(120);
      expect(interpolateTabField(NaN, mockTabs, "width", 120)).toBe(120);

      expect(resolveNearestTab(150, mockTabs)).toBe("home");
      expect(resolveNearestTab(240, mockTabs)).toBe("work");
      expect(resolveNearestTab(355, mockTabs)).toBe("faq");
      expect(resolveNearestTab(500, mockTabs)).toBe("contact");
      expect(resolveNearestTab(100, [])).toBeNull();
      expect(resolveNearestTab(NaN, mockTabs)).toBe("home");
    });

    it("samples recent pointer velocity in a zero-allocation ring buffer and zeros on pause", () => {
      const sampler = createVelocitySampler();
      sampler.reset(100, 1000);
      expect(sampler.sample(1010)).toBe(0);

      for (let i = 1; i <= 15; i++) {
        sampler.push(100 + i * 16, 1000 + i * 16);
      }
      expect(sampler.sample(1240)).toBeCloseTo(1000, 0);

      // Paused > 80ms before release drops release velocity to 0
      expect(sampler.sample(1350)).toBe(0);

      // Extreme spike caps at 4000 px/s
      sampler.reset(0, 2000);
      sampler.push(1000, 2010);
      expect(sampler.sample(2010)).toBe(4000);

      // Invalid/NaN inputs are safely ignored
      sampler.reset(NaN, 3000);
      sampler.push(NaN, 3010);
      expect(sampler.sample(3010)).toBe(0);
    });

    it("preserves expanded drag scaleY while stretching X and respects reduced motion", () => {
      const expandedY = 1.214;
      const sx = computeDragVelocityScaleX(REF_VELOCITY, 7, 1.05, false);
      const sy = computeDragVelocityScaleY(REF_VELOCITY, 7, expandedY, false);
      expect(sx).toBeGreaterThan(1.05);
      expect(sy).toBeGreaterThan(1.18);
      expect(sy).toBeLessThan(expandedY);

      expect(
        computeDragVelocityScaleX(REF_VELOCITY, 7, 1.05, true),
      ).toBeCloseTo(1.05, 5);
      expect(
        computeDragVelocityScaleY(REF_VELOCITY, 7, expandedY, true),
      ).toBeCloseTo(expandedY, 5);
    });

    it("enforces drag origin rules, maintains press expansion during drag, and settles cleanly to idle", () => {
      const controller = createTabsController({ initialValue: "home" });
      for (const tab of mockTabs) {
        controller.registerTab(tab.value);
      }

      // Mouse cannot grab unhovered inactive tab, but can grab active or hovered tab
      expect(controller.canGrabTab("faq", false, "mouse")).toBe(false);
      expect(controller.canGrabTab("home", false, "mouse")).toBe(true);

      controller.hoverTab("work");
      expect(controller.canGrabTab("work", false, "mouse")).toBe(true);

      // Touch (768px+ touchscreen) only allows grabbing active tab, unless live mid-flight hit
      expect(controller.canGrabTab("work", false, "touch")).toBe(false);
      expect(controller.canGrabTab("home", false, "touch")).toBe(true);
      expect(controller.canGrabTab("faq", true, "touch")).toBe(true);

      // Start press + drag from home -> work -> faq
      controller.pressTab("home", "mouse");
      controller.startDrag("home");

      let notifications = 0;
      const unsub = controller.store.subscribe(() => {
        notifications++;
      });

      // Deduplicates identical drag preview updates (no per-frame re-renders)
      controller.setDragPreview("home");
      expect(notifications).toBe(0);

      controller.setDragPreview("faq");
      expect(notifications).toBe(1);

      // Hover events during drag are ignored
      controller.hoverTab("work");
      expect(controller.store.getState().hoveredValue).toBeNull();

      // Expanded press state persists on dragPreviewValue ("faq")
      expect(
        controller.getTabStateMaskFromState(
          controller.store.getState(),
          "faq",
        ) & 64,
      ).toBe(64);
      const faqDragSnap = controller.getTabSnapshot("faq", {
        width: 68,
        height: 42,
      });
      expect(faqDragSnap.isDragPreview).toBe(true);
      expect(faqDragSnap.targetScaleY).toBeGreaterThan(1.15);
      expect(faqDragSnap.scaleSpringX).toBe(SPRING.glassHoverX);
      expect(faqDragSnap.scaleSpringY).toBe(SPRING.glassHoverY);

      // Commit drag and verify setActiveValue("faq") from React sync does NOT kill flightTimer
      controller.commitDrag("faq");
      controller.setActiveValue("faq");
      expect(controller.store.getState().activeValue).toBe("faq");
      expect(controller.store.getState().activePhase).toBe("flight");

      // Post-release synthetic hoverTab is suppressed until real mouse movement
      controller.hoverTab("work");
      expect(controller.store.getState().hoveredValue).toBeNull();
      controller.recordPointerMove(250, 20, 100);
      controller.hoverTab("work");
      expect(controller.store.getState().hoveredValue).toBe("work");

      // Flight -> landing -> idle lifecycle completes cleanly
      vi.advanceTimersByTime(FLIGHT_SETTLE_MS);
      expect(controller.store.getState().activePhase).toBe("landing");
      vi.advanceTimersByTime(LANDING_PULSE_MS);
      expect(controller.store.getState().activePhase).toBe("idle");

      // Cancel drag resets drag/preview/press without changing activeValue
      controller.pressTab("work", "mouse");
      controller.startDrag("work");
      controller.cancelDrag();
      expect(controller.store.getState().activeValue).toBe("faq");
      expect(controller.store.getState().isDragging).toBe(false);
      expect(controller.store.getState().dragPreviewValue).toBeNull();
      expect(controller.store.getState().pressedValue).toBeNull();

      // Explicit 0-distance commit (slow/paused release at target) avoids fake flight stretch
      controller.pressTab("faq", "mouse");
      controller.startDrag("contact");
      controller.commitDrag("contact", 0);
      expect(controller.store.getState().activeValue).toBe("contact");
      expect(controller.store.getState().activePhase).toBe("idle");
      expect(controller.store.getState().activeDistance).toBe(0);

      unsub();
      controller.destroy();
    });

    it("bounds pill edge pull inside the track", () => {
      expect(clampPillCenterForEdgePull(264, mockTabs)).toBe(264);

      const leftPill = clampPillCenterForEdgePull(-100, mockTabs);
      expect(leftPill).toBeLessThan(100);
      expect(leftPill).toBeGreaterThan(98);

      const rightPill = clampPillCenterForEdgePull(700, mockTabs);
      expect(rightPill).toBeGreaterThan(446);
      expect(rightPill).toBeLessThan(448);

      expect(clampPillCenterForEdgePull(100, [])).toBe(0);
    });

    it("clamps horizontal stretch at outer track edges while leaving center stretch untouched", () => {
      expect(clampPillScaleXForTrack(264, 100, 1.35, mockTabs)).toBeCloseTo(
        1.35,
        5,
      );
      // First tab is left=0, width=200, centerX=100 -> max overhang 5px => max width 210 => scale 2.1
      expect(clampPillScaleXForTrack(100, 100, 2.5, mockTabs, 5)).toBeCloseTo(
        2.1,
        5,
      );
      // Last tab is left=400, width=92, centerX=446 -> max right 497 => half 51 => scale 1.02
      expect(clampPillScaleXForTrack(446, 100, 1.15, mockTabs, 5)).toBeCloseTo(
        1.02,
        5,
      );
      // Edge tab narrower than BASE_PILL_WIDTH (100px) also clamps below 1.0 when pulled past edge
      const narrowLastTabs: TabGeometry[] = [
        { value: "home", left: 7, top: 7, width: 184, height: 42, centerX: 99 },
        {
          value: "contact",
          left: 400,
          top: 7,
          width: 80,
          height: 42,
          centerX: 440,
        },
      ];
      expect(
        clampPillScaleXForTrack(441.5, 100, 0.95, narrowLastTabs, 4.5),
      ).toBeCloseTo(0.86, 5);
      expect(clampPillScaleXForTrack(100, 100, 1.2, [])).toBeCloseTo(1.2, 5);
    });

    it("detects uniform-size tab bars and rejects unequal or degenerate geometries", () => {
      const uniformTabs: TabGeometry[] = [
        {
          value: "source",
          left: 4,
          top: 4,
          width: 127.5,
          height: 32,
          centerX: 67.75,
        },
        {
          value: "optimized",
          left: 131.5,
          top: 4,
          width: 127.5,
          height: 32,
          centerX: 195.25,
        },
      ];
      expect(areTabsUniformSize(uniformTabs)).toBe(true);
      expect(areTabsUniformSize(mockTabs)).toBe(false);
      expect(areTabsUniformSize([])).toBe(false);
      expect(
        areTabsUniformSize([
          { value: "a", left: 0, top: 0, width: 0, height: 32, centerX: 0 },
        ]),
      ).toBe(false);
    });

    it("measures untransformed container-local tab boxes preserving sub-pixel precision", () => {
      const mockEl = {
        getBoundingClientRect: () => ({
          left: 147.92,
          top: 211.76,
          width: 196,
          height: 39.2,
        }),
      } as unknown as HTMLElement;
      const containerRect = {
        left: 147.92,
        top: 82.4,
      } as DOMRect;

      // Ancestor scaled to 0.98 (e.g., MobileMenu opening)
      const box = measureElementBoxInContainer(
        mockEl,
        containerRect,
        0.98,
        0.98,
      );
      expect(box).not.toBeNull();
      expect(box?.left).toBeCloseTo(0, 4);
      expect(box?.top).toBeCloseTo(132, 4);
      expect(box?.width).toBeCloseTo(200, 4);
      expect(box?.height).toBeCloseTo(40, 4);

      const zeroEl = {
        getBoundingClientRect: () => ({
          left: 0,
          top: 0,
          width: 0,
          height: 32,
        }),
      } as unknown as HTMLElement;
      expect(
        measureElementBoxInContainer(zeroEl, containerRect, 1, 1),
      ).toBeNull();
    });

    it("keeps draggable tab button bitmasks invariant on hover and isolates drag preview transitions", () => {
      const controller = createTabsController({ initialValue: "home" });
      for (const tab of mockTabs) {
        controller.registerTab(tab.value);
      }

      const initialState = controller.store.getState();
      const homeIdleMask = selectDraggableTabMask(initialState, "home");
      const workIdleMask = selectDraggableTabMask(initialState, "work");
      const faqIdleMask = selectDraggableTabMask(initialState, "faq");

      expect(homeIdleMask).toBe(
        DRAGGABLE_TAB_ACTIVE_BIT |
          DRAGGABLE_TAB_TOUCH_DRAG_BIT |
          DRAGGABLE_TAB_LABEL_ACTIVE_BIT,
      );
      expect(workIdleMask).toBe(0);
      expect(faqIdleMask).toBe(0);

      // Hovering another tab must not change any tab button's bitmask (0 hover re-renders)
      controller.hoverTab("work");
      const hoveredState = controller.store.getState();
      expect(selectDraggableTabMask(hoveredState, "home")).toBe(homeIdleMask);
      expect(selectDraggableTabMask(hoveredState, "work")).toBe(0);
      expect(selectDraggableTabMask(hoveredState, "faq")).toBe(0);
      expect(
        selectHighlightSnapshotSlice(hoveredState, false).pillTargetValue,
      ).toBe("work");

      // Starting drag on home must leave unrelated inactive tabs (work, faq) untouched at 0
      controller.pressTab("home", "mouse");
      controller.startDrag("home");
      const dragHomeState = controller.store.getState();
      expect(selectDraggableTabMask(dragHomeState, "home")).toBe(
        DRAGGABLE_TAB_ACTIVE_BIT | DRAGGABLE_TAB_LABEL_PREVIEW_BIT,
      );
      expect(selectDraggableTabMask(dragHomeState, "work")).toBe(0);
      expect(selectDraggableTabMask(dragHomeState, "faq")).toBe(0);

      // Crossing over faq updates only home (dimmed) and faq (previewed), leaving work untouched
      controller.setDragPreview("faq");
      const dragFaqState = controller.store.getState();
      expect(selectDraggableTabMask(dragFaqState, "home")).toBe(
        DRAGGABLE_TAB_ACTIVE_BIT,
      );
      expect(selectDraggableTabMask(dragFaqState, "work")).toBe(0);
      expect(selectDraggableTabMask(dragFaqState, "faq")).toBe(
        DRAGGABLE_TAB_LABEL_PREVIEW_BIT,
      );
      expect(
        selectHighlightSnapshotSlice(dragFaqState, true).pillTargetValue,
      ).toBe("faq");

      controller.destroy();
    });
  });
});

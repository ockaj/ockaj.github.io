import {
  useState,
  useRef,
  useEffect,
  useLayoutEffect,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import {
  cancelFrame,
  frame,
  useMotionValue,
  useSpring,
  type Process,
} from "motion/react";
import { useResizeObserver } from "../../../hooks/useResizeObserver";
import { SPRING } from "../../../utils/springConfig";
import { glassFeel } from "./config";
import { getEntryDimensions } from "./liquidGlassUtils";
import {
  createGlassGestureEngine,
  type GlassPhysicsTargets,
  type LiquidGlassPhysicsParams,
} from "./glassGestureEngine";

export function useLiquidGlassPhysics({
  effectiveMagnetic,
  effectiveSpringScale = true,
  magneticStrength,
  enableSheen = true,
}: LiquidGlassPhysicsParams) {
  const elementRef = useRef<HTMLElement | null>(null);
  const width = useMotionValue(120);
  const height = useMotionValue(36);
  const [isHovered, setIsHovered] = useState(false);
  const [isHolding, setIsHolding] = useState(false);
  const [pointerType, setPointerType] = useState<"mouse" | "touch">("mouse");

  const [engine] = useState(() =>
    createGlassGestureEngine({
      effectiveMagnetic,
      effectiveSpringScale,
      magneticStrength,
      enableSheen,
    }),
  );

  useLayoutEffect(() => {
    engine.configure({
      effectiveMagnetic,
      effectiveSpringScale,
      magneticStrength,
      enableSheen,
    });
  }, [
    engine,
    effectiveMagnetic,
    effectiveSpringScale,
    magneticStrength,
    enableSheen,
  ]);

  const disposedRef = useRef(false);
  const holdListenersCleanupRef = useRef<(() => void) | null>(null);
  const downFrameRef = useRef<Process | null>(null);
  const endFrameRef = useRef<Process | null>(null);
  const enterFrameRef = useRef<Process | null>(null);
  const mouseMoveFrameRef = useRef<Process | null>(null);
  const pendingReleaseTargetsRef = useRef<GlassPhysicsTargets | null>(null);
  const cachedRectRef = useRef<{
    rect: DOMRect;
    scrollX: number;
    scrollY: number;
  } | null>(null);
  const pendingMouseRef = useRef<{
    target: HTMLElement | null;
    clientX: number;
    clientY: number;
    dirty: boolean;
  }>({ target: null, clientX: 0, clientY: 0, dirty: false });

  useEffect(() => {
    disposedRef.current = false;
    const pendingMouse = pendingMouseRef.current;
    return () => {
      disposedRef.current = true;
      holdListenersCleanupRef.current?.();
      holdListenersCleanupRef.current = null;
      if (downFrameRef.current) {
        cancelFrame(downFrameRef.current);
        downFrameRef.current = null;
      }
      if (endFrameRef.current) {
        cancelFrame(endFrameRef.current);
        endFrameRef.current = null;
      }
      if (enterFrameRef.current) {
        cancelFrame(enterFrameRef.current);
        enterFrameRef.current = null;
      }
      if (mouseMoveFrameRef.current) {
        cancelFrame(mouseMoveFrameRef.current);
        mouseMoveFrameRef.current = null;
      }
      pendingReleaseTargetsRef.current = null;
      pendingMouse.target = null;
      pendingMouse.dirty = false;
      engine.destroy();
    };
  }, [engine]);

  const rawPullX = useMotionValue(0);
  const rawPullY = useMotionValue(0);
  const rawScaleX = useMotionValue(1);
  const rawScaleY = useMotionValue(1);
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const rawSheenOpacity = useMotionValue(0);
  const rawHolding = useMotionValue(0);

  const activeFeel = glassFeel[pointerType === "touch" ? "touch" : "pointer"];
  const activeSpringConfig = isHolding ? activeFeel.press : activeFeel.release;
  const activeScaleSpringY = isHolding ? activeFeel.press : activeFeel.releaseY;
  const activeSheenSpring = isHolding ? activeFeel.press : SPRING.glassMouse;

  const springPullX = useSpring(rawPullX, activeSpringConfig);
  const springPullY = useSpring(rawPullY, activeSpringConfig);
  const springScaleX = useSpring(rawScaleX, activeSpringConfig);
  const springScaleY = useSpring(rawScaleY, activeScaleSpringY);
  const springX = useSpring(mouseX, activeSheenSpring);
  const springY = useSpring(mouseY, activeSheenSpring);
  const sheenOpacity = useSpring(rawSheenOpacity, SPRING.glassOpacity);
  const springHolding = useSpring(rawHolding, SPRING.glassPress);

  const syncMotionTargets = (targets: GlassPhysicsTargets) => {
    if (effectiveMagnetic) {
      rawPullX.set(targets.pullX);
      rawPullY.set(targets.pullY);
    }
    if (effectiveSpringScale) {
      rawScaleX.set(targets.scaleX);
      rawScaleY.set(targets.scaleY);
    }
    if (enableSheen) {
      mouseX.set(targets.mouseX);
      mouseY.set(targets.mouseY);
      rawSheenOpacity.set(targets.sheenOpacity);
      rawHolding.set(targets.holding);
    }
  };

  // Apply release targets after React commits isHolding = false so useSpring
  // switches from activeFeel.press to activeFeel.release before steering back to rest.
  useLayoutEffect(() => {
    if (isHolding) return;
    const pendingRelease = pendingReleaseTargetsRef.current;
    if (!pendingRelease) return;
    pendingReleaseTargetsRef.current = null;
    syncMotionTargets(pendingRelease);
  });

  const syncDimensions = (dims: { width: number; height: number }) => {
    if (width.get() !== dims.width) width.set(dims.width);
    if (height.get() !== dims.height) height.set(dims.height);
  };

  const handleResize = (entry: ResizeObserverEntry) => {
    cachedRectRef.current = null;
    const { width: nextWidth, height: nextHeight } = getEntryDimensions(entry);
    const committed = engine.resize(nextWidth, nextHeight, syncDimensions);
    if (committed) {
      syncDimensions(committed);
    }
  };

  useResizeObserver(isHovered && enableSheen ? elementRef : null, handleResize);

  const detachHoldListeners = () => {
    holdListenersCleanupRef.current?.();
    holdListenersCleanupRef.current = null;
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || e.isPrimary === false) return;
    if (!effectiveMagnetic && !effectiveSpringScale && !enableSheen) return;

    const target = e.currentTarget;
    const {
      pointerId,
      pointerType: rawType,
      button,
      isPrimary,
      clientX,
      clientY,
    } = e;
    const detectedType: "mouse" | "touch" =
      rawType === "touch" || rawType === "pen" ? "touch" : "mouse";
    pendingReleaseTargetsRef.current = null;
    setPointerType(detectedType);
    setIsHolding(true);

    detachHoldListeners();

    const pendingMove = { pointerId, clientX: 0, clientY: 0, dirty: false };
    let moveFrameProcess: Process | null = null;

    const onWindowPointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;
      pendingMove.clientX = moveEvent.clientX;
      pendingMove.clientY = moveEvent.clientY;
      pendingMove.dirty = true;
      if (moveFrameProcess) return;
      moveFrameProcess = frame.read(() => {
        moveFrameProcess = null;
        if (disposedRef.current || !pendingMove.dirty) return;
        pendingMove.dirty = false;
        const next = engine.pointerMove(pendingMove);
        if (!next) return;
        syncMotionTargets(next);
      });
    };

    const onEndHold = (endEvent?: Event) => {
      const pointerEvent =
        endEvent && "pointerId" in endEvent
          ? (endEvent as PointerEvent)
          : undefined;
      if (pointerEvent && pointerEvent.pointerId !== pointerId) return;
      pendingMove.dirty = false;
      detachHoldListeners();
      if (endFrameRef.current) {
        cancelFrame(endFrameRef.current);
      }
      endFrameRef.current = frame.read(() => {
        endFrameRef.current = null;
        if (disposedRef.current) return;
        const liveRect = elementRef.current?.getBoundingClientRect() ?? null;
        const next = engine.pointerUpOrCancel({
          pointerId: pointerEvent?.pointerId,
          clientX: pointerEvent?.clientX,
          clientY: pointerEvent?.clientY,
          liveRect,
        });
        if (!next) return;
        pendingReleaseTargetsRef.current = { ...next };
        setIsHolding(false);
        setIsHovered(next.isHovered);
      });
    };

    window.addEventListener("pointermove", onWindowPointerMove, {
      passive: true,
    });
    window.addEventListener("pointerup", onEndHold);
    window.addEventListener("pointercancel", onEndHold);
    window.addEventListener("blur", onEndHold);

    holdListenersCleanupRef.current = () => {
      pendingMove.dirty = false;
      if (moveFrameProcess) {
        cancelFrame(moveFrameProcess);
        moveFrameProcess = null;
      }
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onEndHold);
      window.removeEventListener("pointercancel", onEndHold);
      window.removeEventListener("blur", onEndHold);
    };

    if (downFrameRef.current) {
      cancelFrame(downFrameRef.current);
    }
    downFrameRef.current = frame.read(() => {
      downFrameRef.current = null;
      if (disposedRef.current) return;
      const rect = target.getBoundingClientRect();
      const next = engine.pointerDown({
        pointerId,
        pointerType: rawType,
        button,
        isPrimary,
        clientX,
        clientY,
        rect,
      });
      if (!next) return;
      syncDimensions(next.dimensions);
      syncMotionTargets(next);
    });
  };

  const handleMouseEnter = (e: ReactMouseEvent<HTMLElement>) => {
    const currentTarget = e.currentTarget;
    const { clientX, clientY } = e;
    setIsHovered(true);
    if (!enableSheen) return;

    if (enterFrameRef.current) {
      cancelFrame(enterFrameRef.current);
    }
    enterFrameRef.current = frame.read(() => {
      enterFrameRef.current = null;
      if (disposedRef.current || !currentTarget) return;
      const rect = currentTarget.getBoundingClientRect();
      cachedRectRef.current = {
        rect,
        scrollX: window.scrollX,
        scrollY: window.scrollY,
      };
      const next = engine.mouseEnter({ clientX, clientY, rect });
      if (!next) return;
      syncDimensions(next.dimensions);
      syncMotionTargets(next);
    });
  };

  const handleMouseMove = (e: ReactMouseEvent<HTMLElement>) => {
    if (isHolding || !enableSheen) return;
    const pending = pendingMouseRef.current;
    pending.target = e.currentTarget;
    pending.clientX = e.clientX;
    pending.clientY = e.clientY;
    pending.dirty = true;
    if (mouseMoveFrameRef.current) return;

    mouseMoveFrameRef.current = frame.read(() => {
      mouseMoveFrameRef.current = null;
      const latest = pendingMouseRef.current;
      if (disposedRef.current || !latest.dirty || !latest.target) return;
      latest.dirty = false;
      const cached = cachedRectRef.current;
      const rect =
        cached &&
        cached.scrollX === window.scrollX &&
        cached.scrollY === window.scrollY
          ? cached.rect
          : latest.target.getBoundingClientRect();
      if (!cached || cached.rect !== rect) {
        cachedRectRef.current = {
          rect,
          scrollX: window.scrollX,
          scrollY: window.scrollY,
        };
      }
      const next = engine.mouseMove({
        clientX: latest.clientX,
        clientY: latest.clientY,
        rect,
      });
      if (!next) return;
      syncMotionTargets(next);
    });
  };

  const handleMouseLeave = () => {
    pendingMouseRef.current.target = null;
    pendingMouseRef.current.dirty = false;
    if (mouseMoveFrameRef.current) {
      cancelFrame(mouseMoveFrameRef.current);
      mouseMoveFrameRef.current = null;
    }
    cachedRectRef.current = null;
    const next = engine.mouseLeave();
    if (!next) return;
    setIsHovered(false);
    syncMotionTargets(next);
  };

  const setElementRef = (node: HTMLElement | null) => {
    elementRef.current = node;
  };

  return {
    setElementRef,
    width,
    height,
    isHovered,
    isHolding,
    springX,
    springY,
    springScaleX,
    springScaleY,
    springHolding,
    sheenOpacity,
    springPullX,
    springPullY,
    handleMouseEnter,
    handleMouseMove,
    handleMouseLeave,
    handlePointerDown,
    shouldSuppressClick: engine.consumeClickSuppression,
  };
}

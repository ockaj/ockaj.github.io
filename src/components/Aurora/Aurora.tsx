import { useEffect, useRef, useState, type RefObject } from "react";
import { ErrorBoundary } from "../ErrorBoundary";
import AuroraFallback from "./AuroraFallback";
import {
  isMobileViewport,
  usePrefersReducedMotion,
} from "../../hooks/useMediaQuery";
import { useResizeObserver } from "../../hooks/useResizeObserver";
import { extractDimensions } from "./auroraUtils";
import { AURORA_CONFIG } from "./auroraShaders";
import { createAuroraGlEngine, type AuroraGlEngine } from "./auroraGlEngine";
import {
  createAuroraWorkerController,
  type AuroraSerializableProps,
  type AuroraWorkerController,
} from "./auroraWorkerBridge";

const NO_VIEW_TRANSITION_STYLE = { viewTransitionName: "none" } as const;
const FALLBACK_ELEMENT = <AuroraFallback />;

type AuroraProps = AuroraSerializableProps;

function resolveViewportDpr(isMobile: boolean): number {
  const preset = isMobile ? AURORA_CONFIG.mobile : AURORA_CONFIG.desktop;
  return Math.min(window.devicePixelRatio || 1.0, preset.maxDpr);
}

function shouldTrackPointer(
  props: AuroraProps,
  prefersReducedMotion: boolean,
): boolean {
  return !prefersReducedMotion && props.mouseInteraction !== false;
}

function createMainThreadController({
  canvas,
  ctn,
  initialW,
  initialH,
  initialDpr,
  isMobile,
  initialProps,
  initialReducedMotion,
  onFallback,
  onContextLost,
  onContextRestored,
}: Readonly<{
  canvas: HTMLCanvasElement;
  ctn: HTMLDivElement;
  initialW: number;
  initialH: number;
  initialDpr: number;
  isMobile: boolean;
  initialProps: AuroraProps;
  initialReducedMotion: boolean;
  onFallback: () => void;
  onContextLost: () => void;
  onContextRestored: () => void;
}>): {
  engine: AuroraGlEngine;
  syncProps: (nextProps: AuroraProps, nextReducedMotion: boolean) => void;
  dispose: () => void;
} | null {
  const engine = createAuroraGlEngine({
    canvas,
    width: initialW,
    height: initialH,
    dpr: initialDpr,
    isMobile,
    props: initialProps,
    prefersReducedMotion: initialReducedMotion,
    hidden: document.hidden,
    scheduler: {
      requestAnimationFrame: (cb) => requestAnimationFrame(cb),
      cancelAnimationFrame: (id) => cancelAnimationFrame(id),
    },
    onFallback,
    onContextLost: () => {
      canvas.style.opacity = "0";
      onContextLost();
    },
    onContextRestored: () => {
      canvas.style.opacity = "1";
      onContextRestored();
    },
    resolveViewportOnRestore: () => {
      const nextIsMobile = isMobileViewport();
      return {
        isMobile: nextIsMobile,
        dpr: resolveViewportDpr(nextIsMobile),
      };
    },
  });

  if (!engine) {
    return null;
  }

  ctn.appendChild(canvas);

  let currentProps = initialProps;
  let currentReducedMotion = initialReducedMotion;
  let pointerListenersAttached = false;
  let pointerRafId = 0;
  let pendingX = 0;
  let pendingY = 0;
  let hasPendingPointer = false;

  const flushPointer = () => {
    pointerRafId = 0;
    if (!hasPendingPointer) return;
    hasPendingPointer = false;
    engine.setPointer(pendingX, pendingY);
  };

  const onPointerMove = (event: PointerEvent) => {
    if (
      event.pointerType !== "mouse" ||
      !shouldTrackPointer(currentProps, currentReducedMotion)
    ) {
      return;
    }
    pendingX = event.clientX;
    pendingY = event.clientY;
    hasPendingPointer = true;
    if (!pointerRafId) {
      pointerRafId = requestAnimationFrame(flushPointer);
    }
  };

  const onPointerLeave = () => {
    hasPendingPointer = false;
    engine.leavePointer();
  };

  const detachPointerListeners = () => {
    if (!pointerListenersAttached) return;
    pointerListenersAttached = false;
    hasPendingPointer = false;
    if (pointerRafId) {
      cancelAnimationFrame(pointerRafId);
      pointerRafId = 0;
    }
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerdown", onPointerMove);
    document.documentElement.removeEventListener(
      "pointerleave",
      onPointerLeave,
    );
    window.removeEventListener("blur", onPointerLeave);
  };

  const syncPointerListeners = () => {
    const enabled = shouldTrackPointer(currentProps, currentReducedMotion);
    if (enabled && !pointerListenersAttached) {
      pointerListenersAttached = true;
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      window.addEventListener("pointerdown", onPointerMove, { passive: true });
      document.documentElement.addEventListener(
        "pointerleave",
        onPointerLeave,
        { passive: true },
      );
      window.addEventListener("blur", onPointerLeave, { passive: true });
    } else if (!enabled && pointerListenersAttached) {
      detachPointerListeners();
    }
  };

  const handleVisibilityChange = () => {
    engine.setHidden(document.hidden);
  };

  document.addEventListener("visibilitychange", handleVisibilityChange);
  syncPointerListeners();

  return {
    engine,
    syncProps(nextProps, nextReducedMotion) {
      currentProps = nextProps;
      currentReducedMotion = nextReducedMotion;
      syncPointerListeners();
      engine.updateProps(nextProps, nextReducedMotion);
    },
    dispose() {
      detachPointerListeners();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      engine.dispose();
      if (canvas.parentNode === ctn) {
        ctn.removeChild(canvas);
      }
    },
  };
}

function useAuroraCanvas(
  props: Readonly<AuroraProps>,
  container: RefObject<HTMLDivElement | null>,
) {
  const {
    colorStops,
    amplitude,
    blend,
    speed,
    time,
    height,
    scale,
    glow,
    brightness,
    layers,
    mouseInteraction,
    intro,
    opacity,
    paused,
  } = props;
  const prefersReducedMotion = usePrefersReducedMotion();
  const propsRef = useRef<AuroraProps>(props);
  const prefersReducedMotionRef = useRef(prefersReducedMotion);
  const [isContextLost, setIsContextLost] = useState(false);
  const resizeRef = useRef<((entry: ResizeObserverEntry) => void) | null>(null);
  const syncControllerPropsRef = useRef<
    ((nextProps: AuroraProps, nextReducedMotion: boolean) => void) | null
  >(null);

  useEffect(() => {
    const nextProps: AuroraProps = {
      colorStops,
      amplitude,
      blend,
      speed,
      time,
      height,
      scale,
      glow,
      brightness,
      layers,
      mouseInteraction,
      intro,
      opacity,
      paused,
    };
    propsRef.current = nextProps;
    prefersReducedMotionRef.current = prefersReducedMotion;
    syncControllerPropsRef.current?.(nextProps, prefersReducedMotion);
  }, [
    colorStops,
    amplitude,
    blend,
    speed,
    time,
    height,
    scale,
    glow,
    brightness,
    layers,
    mouseInteraction,
    intro,
    opacity,
    paused,
    prefersReducedMotion,
  ]);

  useEffect(() => {
    let cancelled = false;
    const ctn = container.current;
    if (!ctn) return;

    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      backgroundColor: "transparent",
      viewTransitionName: "none",
    });

    const isMobile = isMobileViewport();
    const initialW = ctn.clientWidth || window.innerWidth || 1;
    const initialH = ctn.clientHeight || window.innerHeight || 1;
    const initialDpr = resolveViewportDpr(isMobile);

    const markContextLost = () => {
      if (!cancelled) {
        setIsContextLost(true);
      }
    };
    const markContextRestored = () => {
      if (!cancelled) {
        setIsContextLost(false);
      }
    };

    const workerController: AuroraWorkerController | null =
      createAuroraWorkerController({
        canvas,
        width: initialW,
        height: initialH,
        dpr: initialDpr,
        isMobile,
        props: propsRef.current,
        prefersReducedMotion: prefersReducedMotionRef.current,
        onContextLost: markContextLost,
        onContextRestored: markContextRestored,
      });

    if (workerController) {
      ctn.appendChild(canvas);
      syncControllerPropsRef.current = (nextProps, nextReducedMotion) => {
        workerController.syncProps(nextProps, nextReducedMotion);
      };
      resizeRef.current = (entry: ResizeObserverEntry) => {
        const [newW, newH] = extractDimensions(entry);
        if (newW <= 0 || newH <= 0) return;
        const nextIsMobile = isMobileViewport();
        workerController.resize(
          newW,
          newH,
          resolveViewportDpr(nextIsMobile),
          nextIsMobile,
        );
      };
      return () => {
        cancelled = true;
        syncControllerPropsRef.current = null;
        resizeRef.current = null;
        workerController.dispose();
        if (canvas.parentNode === ctn) {
          ctn.removeChild(canvas);
        }
      };
    }

    const mainController = createMainThreadController({
      canvas,
      ctn,
      initialW,
      initialH,
      initialDpr,
      isMobile,
      initialProps: propsRef.current,
      initialReducedMotion: prefersReducedMotionRef.current,
      onFallback: () => {
        console.warn(
          "Hardware WebGL2 acceleration unavailable. Applying static Aurora fallback.",
        );
        queueMicrotask(markContextLost);
      },
      onContextLost: markContextLost,
      onContextRestored: markContextRestored,
    });

    if (!mainController) {
      return () => {
        cancelled = true;
      };
    }

    syncControllerPropsRef.current = mainController.syncProps;
    resizeRef.current = (entry: ResizeObserverEntry) => {
      const [newW, newH] = extractDimensions(entry);
      if (newW <= 0 || newH <= 0) return;
      const nextIsMobile = isMobileViewport();
      mainController.engine.resize(
        newW,
        newH,
        resolveViewportDpr(nextIsMobile),
        nextIsMobile,
      );
    };

    return () => {
      cancelled = true;
      syncControllerPropsRef.current = null;
      resizeRef.current = null;
      mainController.dispose();
    };
  }, [container]);

  useResizeObserver(container, (entry) => {
    resizeRef.current?.(entry);
  });

  useEffect(() => {
    const root = document.documentElement;
    if (isContextLost) {
      root.dataset.gpu = "software";
    } else {
      delete root.dataset.gpu;
    }
    return () => {
      delete root.dataset.gpu;
    };
  }, [isContextLost]);

  return { isContextLost };
}

function AuroraCanvas(props: Readonly<AuroraProps>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isContextLost } = useAuroraCanvas(props, containerRef);

  return (
    <div
      ref={containerRef}
      className="relative size-full"
      style={NO_VIEW_TRANSITION_STYLE}
    >
      {isContextLost ? FALLBACK_ELEMENT : null}
    </div>
  );
}

function Aurora(props: Readonly<AuroraProps>) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh"
      style={NO_VIEW_TRANSITION_STYLE}
    >
      <div className="relative size-full">
        <ErrorBoundary fallback={FALLBACK_ELEMENT}>
          <AuroraCanvas {...props} />
        </ErrorBoundary>
      </div>
    </div>
  );
}

export default Aurora;

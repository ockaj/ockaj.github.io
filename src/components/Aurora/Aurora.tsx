import { useEffect, useRef, useState, type RefObject } from "react";
import { ErrorBoundary } from "../ErrorBoundary";
import { clamp } from "motion/react";
import AuroraFallback from "./AuroraFallback";
import {
  isMobileViewport,
  usePrefersReducedMotion,
} from "../../hooks/useMediaQuery";
import { useResizeObserver } from "../../hooks/useResizeObserver";
import {
  MAX_STOPS,
  MAX_LAYERS,
  hexToRgb,
  toOklch,
  unwrapHues,
  areStopsEqual,
  normalizeStops,
  getInitialReveal,
  extractDimensions,
  isSoftwareWebGLRenderer,
} from "./auroraUtils";
import {
  AURORA_CONFIG,
  activateProgram,
  createAuroraProgram,
  createQuadBuffers,
  createAuroraResources,
} from "./auroraShaders";
import {
  createAuroraWorkerController,
  type AuroraWorkerController,
} from "./auroraWorkerBridge";

const NO_VIEW_TRANSITION_STYLE = { viewTransitionName: "none" } as const;
const FALLBACK_ELEMENT = <AuroraFallback />;

interface AuroraProps {
  colorStops?: readonly string[] | string[];
  amplitude?: number;
  blend?: number;
  speed?: number;
  time?: number;
  height?: number;
  scale?: number;
  glow?: number;
  brightness?: number;
  layers?: number;
  mouseInteraction?: boolean;
  intro?: boolean;
  opacity?: number;
  paused?: boolean;
}

function getAuroraPreset(isMobile: boolean) {
  return isMobile ? AURORA_CONFIG.mobile : AURORA_CONFIG.desktop;
}

function resolveViewportDpr(isMobile: boolean): number {
  const preset = getAuroraPreset(isMobile);
  return Math.min(window.devicePixelRatio || 1.0, preset.maxDpr);
}

function syncCanvasSize(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  dpr: number,
): boolean {
  const pixelW = Math.max(1, Math.round(width * dpr));
  const pixelH = Math.max(1, Math.round(height * dpr));
  if (canvas.width === pixelW && canvas.height === pixelH) {
    return false;
  }
  canvas.width = pixelW;
  canvas.height = pixelH;
  return true;
}

function updatePointerFollow(
  dt: number,
  pointer: { x: number; y: number; inside: boolean },
  view: { width: number; height: number },
  state: { px: number; py: number; reach: number },
  engaged: boolean,
): void {
  const follow = 1 - Math.exp(-dt / 0.35);
  if (engaged) {
    const tx = (pointer.x - view.width / 2) / Math.max(1, view.height);
    const ty = pointer.y / Math.max(1, view.height);
    state.px += (tx - state.px) * follow;
    state.py += (ty - state.py) * follow;
  }
  const reachDamping = engaged ? 0.45 : 1.2;
  state.reach +=
    ((engaged ? 1 : 0) - state.reach) * (1 - Math.exp(-dt / reachDamping));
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
  const triggerRef = useRef<(() => void) | null>(null);
  const pauseRef = useRef<(() => void) | null>(null);
  const markDirtyRef = useRef<(() => void) | null>(null);
  const [isContextLost, setIsContextLost] = useState(false);
  const isContextLostRef = useRef(false);
  const resizeRef = useRef<((entry: ResizeObserverEntry) => void) | null>(null);
  const workerControllerRef = useRef<AuroraWorkerController | null>(null);

  useEffect(() => {
    const prev = propsRef.current;
    const prevReducedMotion = prefersReducedMotionRef.current;
    const visualChanged =
      prev.colorStops !== colorStops ||
      prev.amplitude !== amplitude ||
      prev.blend !== blend ||
      prev.height !== height ||
      prev.scale !== scale ||
      prev.glow !== glow ||
      prev.brightness !== brightness ||
      prev.layers !== layers ||
      prev.opacity !== opacity;
    const timeChanged = prev.time !== time || prev.speed !== speed;
    const lifecycleChanged =
      prev.paused !== paused || prevReducedMotion !== prefersReducedMotion;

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

    if (workerControllerRef.current) {
      workerControllerRef.current.syncProps(
        nextProps,
        Boolean(prefersReducedMotion),
      );
      return;
    }

    if (visualChanged) {
      markDirtyRef.current?.();
    }
    if (
      (visualChanged || timeChanged) &&
      !lifecycleChanged &&
      prefersReducedMotion &&
      !paused
    ) {
      triggerRef.current?.();
    }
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

    const contextAttributes: WebGLContextAttributes = {
      alpha: true,
      depth: false,
      stencil: false,
      antialias: false,
      premultipliedAlpha: true,
      powerPreference: "low-power",
      failIfMajorPerformanceCaveat: true,
    };

    const canvas = document.createElement("canvas");
    Object.assign(canvas.style, {
      position: "absolute",
      inset: "0",
      width: "100%",
      height: "100%",
      backgroundColor: "transparent",
      viewTransitionName: "none",
    });

    let isMobile = isMobileViewport();
    const initialW = ctn.clientWidth || window.innerWidth || 1;
    const initialH = ctn.clientHeight || window.innerHeight || 1;
    const initialDpr = resolveViewportDpr(isMobile);

    const workerController = createAuroraWorkerController({
      canvas,
      width: initialW,
      height: initialH,
      dpr: initialDpr,
      isMobile,
      props: propsRef.current,
      prefersReducedMotion: Boolean(prefersReducedMotionRef.current),
      onContextLost: () => {
        if (!cancelled) {
          isContextLostRef.current = true;
          setIsContextLost(true);
        }
      },
      onContextRestored: () => {
        if (!cancelled) {
          isContextLostRef.current = false;
          setIsContextLost(false);
        }
      },
    });

    if (workerController) {
      ctn.appendChild(canvas);
      workerControllerRef.current = workerController;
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
        workerControllerRef.current = null;
        resizeRef.current = null;
        workerController.dispose();
        if (canvas.parentNode === ctn) {
          ctn.removeChild(canvas);
        }
      };
    }

    const gl = canvas.getContext("webgl2", contextAttributes);

    if (!gl || isSoftwareWebGLRenderer(gl)) {
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      console.warn(
        "Hardware WebGL2 acceleration unavailable. Applying static Aurora fallback.",
      );
      isContextLostRef.current = true;
      queueMicrotask(() => {
        if (!cancelled) {
          setIsContextLost(true);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    const activeGl = gl;
    const loseContextExt = activeGl.getExtension("WEBGL_lose_context");
    let programData = createAuroraProgram(activeGl);
    let quadData = createQuadBuffers(activeGl);

    if (!programData || !quadData.vao || !quadData.buffer) {
      if (quadData.vao) activeGl.deleteVertexArray(quadData.vao);
      if (quadData.buffer) activeGl.deleteBuffer(quadData.buffer);
      if (programData) activeGl.deleteProgram(programData.program);
      loseContextExt?.loseContext();
      console.warn(
        "WebGL shader or buffer creation failed. Applying SVG fallback.",
      );
      isContextLostRef.current = true;
      queueMicrotask(() => {
        if (!cancelled) {
          setIsContextLost(true);
        }
      });
      return () => {
        cancelled = true;
      };
    }

    syncCanvasSize(canvas, initialW, initialH, initialDpr);
    ctn.appendChild(canvas);

    const palette = new Float32Array(MAX_STOPS * 3);
    let stopCount = 0;
    let prevStops: readonly string[] | null = null;
    let configDirty = true;
    markDirtyRef.current = () => {
      configDirty = true;
    };

    const updatePalette = (stops: readonly string[]) => {
      const normalized = normalizeStops(stops);
      const oklchStops = unwrapHues(
        normalized.map((hex) => toOklch(hexToRgb(hex))),
      );
      palette.fill(0);
      for (let i = 0; i < oklchStops.length; i++) {
        const s = oklchStops[i];
        palette[i * 3] = s[0];
        palette[i * 3 + 1] = s[1];
        palette[i * 3 + 2] = s[2];
      }
      stopCount = oklchStops.length;
    };

    const view = { width: initialW, height: initialH };
    const pointer = { x: 0, y: 0, inside: false };
    const state = {
      px: 0,
      py: 0.5,
      reach: 0,
      reveal: getInitialReveal(
        propsRef.current.intro ?? AURORA_CONFIG.intro,
        prefersReducedMotionRef.current,
        propsRef.current.paused,
      ),
    };

    let animateId = 0;
    let previousWallTime = 0;
    let virtualTime = 0;
    let frameAccumulator = 0;
    let needsReanchor = true;

    const render = () => {
      if (
        isContextLostRef.current ||
        !programData ||
        !quadData.vao ||
        activeGl.isContextLost()
      ) {
        return;
      }
      const { program, uniforms } = programData;
      activeGl.viewport(0, 0, canvas.width, canvas.height);
      activateProgram(activeGl, program);
      activeGl.bindVertexArray(quadData.vao);

      const stops = propsRef.current.colorStops ?? AURORA_CONFIG.colorStops;
      if (!areStopsEqual(stops, prevStops)) {
        prevStops = stops;
        updatePalette(stops);
        configDirty = true;
      }

      if (configDirty) {
        configDirty = false;
        const preset = getAuroraPreset(isMobile);
        const resolvedLayers =
          propsRef.current.layers !== undefined
            ? clamp(1, MAX_LAYERS, Math.round(propsRef.current.layers))
            : preset.layers;
        const resolvedHeight = propsRef.current.height ?? preset.height;
        const resolvedScale = propsRef.current.scale ?? preset.scale;
        const resolvedAmplitude =
          propsRef.current.amplitude ?? preset.amplitude;

        activeGl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
        activeGl.uniform3fv(uniforms.uStops, palette);
        activeGl.uniform1i(uniforms.uStopCount, stopCount);
        activeGl.uniform1f(uniforms.uAmplitude, resolvedAmplitude);
        activeGl.uniform1f(
          uniforms.uBlend,
          propsRef.current.blend ?? AURORA_CONFIG.blend,
        );
        activeGl.uniform1f(uniforms.uHeight, resolvedHeight);
        activeGl.uniform1f(uniforms.uScale, resolvedScale);
        activeGl.uniform1f(
          uniforms.uGlow,
          propsRef.current.glow ?? AURORA_CONFIG.glow,
        );
        activeGl.uniform1f(
          uniforms.uBrightness,
          propsRef.current.brightness ?? AURORA_CONFIG.brightness,
        );
        activeGl.uniform1i(uniforms.uLayers, resolvedLayers);
        activeGl.uniform1f(
          uniforms.uOpacity,
          propsRef.current.opacity ?? AURORA_CONFIG.opacity,
        );
      }

      const speed = propsRef.current.speed ?? AURORA_CONFIG.speed;
      const timeUniform =
        propsRef.current.time !== undefined
          ? propsRef.current.time * speed * 0.1
          : virtualTime;

      activeGl.uniform1f(uniforms.uTime, timeUniform);
      activeGl.uniform3f(uniforms.uPointer, state.px, state.py, state.reach);
      const revealFactor = 1 - Math.pow(1 - state.reveal, 3);
      activeGl.uniform1f(uniforms.uReveal, revealFactor);

      activeGl.drawArrays(activeGl.TRIANGLES, 0, 3);
    };

    const update = (now: number) => {
      if (isContextLostRef.current || activeGl.isContextLost()) {
        animateId = 0;
        return;
      }
      if (prefersReducedMotionRef.current) {
        animateId = 0;
        state.reveal = 1;
        state.reach = 0;
        render();
        return;
      }
      if (propsRef.current.paused) {
        animateId = 0;
        needsReanchor = true;
        return;
      }

      animateId = requestAnimationFrame(update);

      let dt: number;
      if (needsReanchor || previousWallTime === 0) {
        previousWallTime = now;
        needsReanchor = false;
        frameAccumulator = 0;
        dt = 1 / 60;
      } else {
        const rawDeltaSeconds = (now - previousWallTime) * 0.001;
        previousWallTime = now;
        dt = clamp(0.0005, 0.1, rawDeltaSeconds);
      }

      const preset = getAuroraPreset(isMobile);
      const targetFps = preset.targetFps;
      if (targetFps > 0) {
        const targetInterval = 1.0 / targetFps;
        frameAccumulator += dt;
        if (frameAccumulator < targetInterval) {
          return;
        }
        const steps = Math.min(
          3,
          Math.floor(frameAccumulator / targetInterval),
        );
        dt = steps * targetInterval;
        frameAccumulator -= dt;
      }

      const speed = propsRef.current.speed ?? AURORA_CONFIG.speed;
      virtualTime += dt * speed;

      const engaged =
        (propsRef.current.mouseInteraction ?? AURORA_CONFIG.mouseInteraction) &&
        pointer.inside &&
        !prefersReducedMotionRef.current;
      updatePointerFollow(dt, pointer, view, state, engaged);

      if ((propsRef.current.intro ?? AURORA_CONFIG.intro) === false) {
        state.reveal = 1;
      } else if (state.reveal < 1) {
        state.reveal = Math.min(
          1,
          state.reveal + dt / AURORA_CONFIG.introSeconds,
        );
      }

      render();
    };

    const wake = () => {
      if (
        isContextLostRef.current ||
        activeGl.isContextLost() ||
        propsRef.current.paused ||
        document.hidden
      ) {
        return;
      }
      if (prefersReducedMotionRef.current) {
        if (animateId) {
          cancelAnimationFrame(animateId);
          animateId = 0;
        }
        state.reveal = 1;
        state.reach = 0;
        render();
        return;
      }
      if (!animateId) {
        needsReanchor = true;
        animateId = requestAnimationFrame(update);
      }
    };
    triggerRef.current = wake;

    const pause = () => {
      if (animateId) {
        cancelAnimationFrame(animateId);
        animateId = 0;
      }
      needsReanchor = true;
    };
    pauseRef.current = pause;

    let w = initialW;
    let h = initialH;
    let lastDpr = initialDpr;
    function resize(entry?: ResizeObserverEntry) {
      if (!ctn || !entry) return;
      const [newW, newH] = extractDimensions(entry);
      if (newW <= 0 || newH <= 0) return;
      const nextIsMobile = isMobileViewport();
      const mobileChanged = nextIsMobile !== isMobile;
      const currentDpr = resolveViewportDpr(nextIsMobile);
      if (newW !== w || newH !== h || mobileChanged || currentDpr !== lastDpr) {
        w = newW;
        h = newH;
        isMobile = nextIsMobile;
        lastDpr = currentDpr;
        view.width = w;
        view.height = h;
        const resized = syncCanvasSize(canvas, w, h, currentDpr);
        if (resized || mobileChanged) {
          configDirty = true;
        }
        activeGl.viewport(0, 0, canvas.width, canvas.height);
        if (
          !isContextLostRef.current &&
          !activeGl.isContextLost() &&
          (!propsRef.current.paused || state.reveal > 0)
        ) {
          render();
        }
        wake();
      }
    }
    resizeRef.current = resize;

    const onPointerMove = (event: PointerEvent) => {
      if (
        event.pointerType !== "mouse" ||
        prefersReducedMotionRef.current ||
        (propsRef.current.mouseInteraction ??
          AURORA_CONFIG.mouseInteraction) === false
      ) {
        return;
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      const wasInside = pointer.inside;
      pointer.inside =
        event.clientX >= 0 &&
        event.clientY >= 0 &&
        event.clientX <= view.width &&
        event.clientY <= view.height;
      if (pointer.inside && !wasInside) {
        state.px = (event.clientX - view.width / 2) / Math.max(1, view.height);
        state.py = event.clientY / Math.max(1, view.height);
      }
      wake();
    };

    const onPointerLeave = () => {
      if (!pointer.inside) return;
      pointer.inside = false;
      if (!prefersReducedMotionRef.current) {
        wake();
      }
    };

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      isContextLostRef.current = true;
      setIsContextLost(true);
      if (animateId) {
        cancelAnimationFrame(animateId);
        animateId = 0;
      }
      needsReanchor = true;
      canvas.style.opacity = "0";
    };

    const handleContextRestored = () => {
      try {
        const restored = createAuroraResources(activeGl);
        if (!restored) {
          console.warn(
            "WebGL resource restoration failed. Maintaining SVG fallback.",
          );
          isContextLostRef.current = true;
          setIsContextLost(true);
          return;
        }
        programData = restored.program;
        quadData = restored.quad;
        isMobile = isMobileViewport();
        lastDpr = resolveViewportDpr(isMobile);
        syncCanvasSize(canvas, w, h, lastDpr);
        prevStops = null;
        configDirty = true;
        isContextLostRef.current = false;
        setIsContextLost(false);
        canvas.style.opacity = "1";
        needsReanchor = true;
        wake();
      } catch (err) {
        console.warn("WebGL resource restoration failed:", err);
        isContextLostRef.current = true;
        setIsContextLost(true);
      }
    };

    canvas.addEventListener("webglcontextlost", handleContextLost, false);
    canvas.addEventListener(
      "webglcontextrestored",
      handleContextRestored,
      false,
    );

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animateId) {
          cancelAnimationFrame(animateId);
          animateId = 0;
        }
        needsReanchor = true;
      } else {
        needsReanchor = true;
        wake();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerdown", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerLeave, {
      passive: true,
    });
    window.addEventListener("blur", onPointerLeave, { passive: true });

    return () => {
      cancelled = true;
      if (animateId) cancelAnimationFrame(animateId);
      triggerRef.current = null;
      pauseRef.current = null;
      markDirtyRef.current = null;
      resizeRef.current = null;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerMove);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave,
      );
      window.removeEventListener("blur", onPointerLeave);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      if (ctn && canvas.parentNode === ctn) {
        ctn.removeChild(canvas);
      }
      if (quadData.vao) activeGl.deleteVertexArray(quadData.vao);
      if (quadData.buffer) activeGl.deleteBuffer(quadData.buffer);
      if (programData) activeGl.deleteProgram(programData.program);
      loseContextExt?.loseContext();
    };
  }, [container]);

  useResizeObserver(container, (entry) => {
    resizeRef.current?.(entry);
  });

  useEffect(() => {
    if (paused) {
      pauseRef.current?.();
    } else if (triggerRef.current) {
      triggerRef.current();
    }
  }, [paused, prefersReducedMotion]);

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

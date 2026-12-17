import {
  MAX_STOPS,
  MAX_LAYERS,
  hexToRgb,
  toOklch,
  unwrapHues,
  areStopsEqual,
  normalizeStops,
  getInitialReveal,
  isSoftwareWebGLRenderer,
} from "./auroraUtils";
import {
  AURORA_CONFIG,
  activateProgram,
  createAuroraProgram,
  createQuadBuffers,
  createAuroraResources,
  type AuroraProgram,
} from "./auroraShaders";
import type {
  AuroraSerializableProps,
  AuroraWorkerInMessage,
  AuroraWorkerOutMessage,
} from "./auroraWorkerBridge";

interface AuroraWorkerScope {
  onmessage: ((event: MessageEvent<AuroraWorkerInMessage>) => void) | null;
  postMessage: (message: AuroraWorkerOutMessage) => void;
  requestAnimationFrame: (callback: (time: number) => void) => number;
  cancelAnimationFrame: (id: number) => void;
}

const workerScope = globalThis as unknown as AuroraWorkerScope;

const CONTEXT_ATTRIBUTES: WebGLContextAttributes = {
  alpha: true,
  depth: false,
  stencil: false,
  antialias: false,
  premultipliedAlpha: true,
  powerPreference: "low-power",
  failIfMajorPerformanceCaveat: true,
};

function clampNumber(min: number, max: number, value: number): number {
  return Math.min(max, Math.max(min, value));
}

function getAuroraPreset(isMobile: boolean) {
  return isMobile ? AURORA_CONFIG.mobile : AURORA_CONFIG.desktop;
}

function syncOffscreenSize(
  canvas: OffscreenCanvas,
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

interface WorkerEngine {
  updateProps: (
    nextProps: AuroraSerializableProps,
    nextReducedMotion: boolean,
  ) => void;
  resize: (width: number, height: number, dpr: number, mobile: boolean) => void;
  setPointer: (x: number, y: number) => void;
  leavePointer: () => void;
  setHidden: (hidden: boolean) => void;
  dispose: () => void;
}

function createWorkerEngine(
  canvas: OffscreenCanvas,
  initialWidth: number,
  initialHeight: number,
  initialDpr: number,
  initialIsMobile: boolean,
  initialProps: AuroraSerializableProps,
  initialReducedMotion: boolean,
  initialHidden: boolean,
): WorkerEngine | null {
  const gl = canvas.getContext("webgl2", CONTEXT_ATTRIBUTES);
  if (!gl || isSoftwareWebGLRenderer(gl)) {
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    workerScope.postMessage({ type: "fallback" });
    return null;
  }

  const loseContextExt = gl.getExtension("WEBGL_lose_context");
  let programData: AuroraProgram | null = createAuroraProgram(gl);
  let quadData = createQuadBuffers(gl);

  if (!programData || !quadData.vao || !quadData.buffer) {
    if (quadData.vao) gl.deleteVertexArray(quadData.vao);
    if (quadData.buffer) gl.deleteBuffer(quadData.buffer);
    if (programData) gl.deleteProgram(programData.program);
    loseContextExt?.loseContext();
    workerScope.postMessage({ type: "fallback" });
    return null;
  }

  let currentProps = initialProps;
  let prefersReducedMotion = initialReducedMotion;
  let isMobile = initialIsMobile;
  let isHidden = initialHidden;
  let isContextLost = false;

  const view = { width: initialWidth, height: initialHeight };
  let lastDpr = initialDpr;
  syncOffscreenSize(canvas, view.width, view.height, lastDpr);

  const palette = new Float32Array(MAX_STOPS * 3);
  let stopCount = 0;
  let prevStops: readonly string[] | null = null;
  let configDirty = true;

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

  const pointer = { x: 0, y: 0, inside: false };
  const state = {
    px: 0,
    py: 0.5,
    reach: 0,
    reveal: getInitialReveal(
      currentProps.intro ?? AURORA_CONFIG.intro,
      prefersReducedMotion,
      currentProps.paused,
    ),
  };

  let animateId = 0;
  let previousWallTime = 0;
  let virtualTime = 0;
  let frameAccumulator = 0;
  let needsReanchor = true;

  const render = () => {
    if (isContextLost || !programData || !quadData.vao || gl.isContextLost()) {
      return;
    }
    const { program, uniforms } = programData;
    gl.viewport(0, 0, canvas.width, canvas.height);
    activateProgram(gl, program);
    gl.bindVertexArray(quadData.vao);

    const stops = currentProps.colorStops ?? AURORA_CONFIG.colorStops;
    if (!areStopsEqual(stops, prevStops)) {
      prevStops = stops;
      updatePalette(stops);
      configDirty = true;
    }

    if (configDirty) {
      configDirty = false;
      const preset = getAuroraPreset(isMobile);
      const resolvedLayers =
        currentProps.layers !== undefined
          ? clampNumber(1, MAX_LAYERS, Math.round(currentProps.layers))
          : preset.layers;
      const resolvedHeight = currentProps.height ?? preset.height;
      const resolvedScale = currentProps.scale ?? preset.scale;
      const resolvedAmplitude = currentProps.amplitude ?? preset.amplitude;

      gl.uniform2f(uniforms.uResolution, canvas.width, canvas.height);
      gl.uniform3fv(uniforms.uStops, palette);
      gl.uniform1i(uniforms.uStopCount, stopCount);
      gl.uniform1f(uniforms.uAmplitude, resolvedAmplitude);
      gl.uniform1f(uniforms.uBlend, currentProps.blend ?? AURORA_CONFIG.blend);
      gl.uniform1f(uniforms.uHeight, resolvedHeight);
      gl.uniform1f(uniforms.uScale, resolvedScale);
      gl.uniform1f(uniforms.uGlow, currentProps.glow ?? AURORA_CONFIG.glow);
      gl.uniform1f(
        uniforms.uBrightness,
        currentProps.brightness ?? AURORA_CONFIG.brightness,
      );
      gl.uniform1i(uniforms.uLayers, resolvedLayers);
      gl.uniform1f(
        uniforms.uOpacity,
        currentProps.opacity ?? AURORA_CONFIG.opacity,
      );
    }

    const speed = currentProps.speed ?? AURORA_CONFIG.speed;
    const timeUniform =
      currentProps.time !== undefined
        ? currentProps.time * speed * 0.1
        : virtualTime;

    gl.uniform1f(uniforms.uTime, timeUniform);
    gl.uniform3f(uniforms.uPointer, state.px, state.py, state.reach);
    const revealFactor = 1 - Math.pow(1 - state.reveal, 3);
    gl.uniform1f(uniforms.uReveal, revealFactor);

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const pauseLoop = () => {
    if (animateId) {
      workerScope.cancelAnimationFrame(animateId);
      animateId = 0;
    }
    needsReanchor = true;
  };

  const update = (now: number) => {
    if (isContextLost || gl.isContextLost()) {
      animateId = 0;
      return;
    }
    if (prefersReducedMotion) {
      animateId = 0;
      state.reveal = 1;
      state.reach = 0;
      render();
      return;
    }
    if (currentProps.paused) {
      animateId = 0;
      needsReanchor = true;
      return;
    }

    animateId = workerScope.requestAnimationFrame(update);

    let dt: number;
    if (needsReanchor || previousWallTime === 0) {
      previousWallTime = now;
      needsReanchor = false;
      frameAccumulator = 0;
      dt = 1 / 60;
    } else {
      const rawDeltaSeconds = (now - previousWallTime) * 0.001;
      previousWallTime = now;
      dt = clampNumber(0.0005, 0.1, rawDeltaSeconds);
    }

    const preset = getAuroraPreset(isMobile);
    const targetFps = preset.targetFps;
    if (targetFps > 0) {
      const targetInterval = 1.0 / targetFps;
      frameAccumulator += dt;
      if (frameAccumulator < targetInterval) {
        return;
      }
      const steps = Math.min(3, Math.floor(frameAccumulator / targetInterval));
      dt = steps * targetInterval;
      frameAccumulator -= dt;
    }

    const speed = currentProps.speed ?? AURORA_CONFIG.speed;
    virtualTime += dt * speed;

    const engaged =
      (currentProps.mouseInteraction ?? AURORA_CONFIG.mouseInteraction) &&
      pointer.inside &&
      !prefersReducedMotion;
    updatePointerFollow(dt, pointer, view, state, engaged);

    if ((currentProps.intro ?? AURORA_CONFIG.intro) === false) {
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
      isContextLost ||
      gl.isContextLost() ||
      currentProps.paused ||
      isHidden
    ) {
      return;
    }
    if (prefersReducedMotion) {
      if (animateId) {
        workerScope.cancelAnimationFrame(animateId);
        animateId = 0;
      }
      state.reveal = 1;
      state.reach = 0;
      render();
      return;
    }
    if (!animateId) {
      needsReanchor = true;
      animateId = workerScope.requestAnimationFrame(update);
    }
  };

  const handleContextLost = (e: Event) => {
    e.preventDefault();
    isContextLost = true;
    pauseLoop();
    workerScope.postMessage({ type: "contextLost" });
  };

  const handleContextRestored = () => {
    try {
      const restored = createAuroraResources(gl);
      if (!restored) {
        isContextLost = true;
        workerScope.postMessage({ type: "contextLost" });
        return;
      }
      programData = restored.program;
      quadData = restored.quad;
      syncOffscreenSize(canvas, view.width, view.height, lastDpr);
      prevStops = null;
      configDirty = true;
      isContextLost = false;
      needsReanchor = true;
      workerScope.postMessage({ type: "contextRestored" });
      wake();
    } catch {
      isContextLost = true;
      workerScope.postMessage({ type: "contextLost" });
    }
  };

  canvas.addEventListener("webglcontextlost", handleContextLost, false);
  canvas.addEventListener("webglcontextrestored", handleContextRestored, false);

  wake();

  return {
    updateProps(nextProps, nextReducedMotion) {
      const prev = currentProps;
      const prevReduced = prefersReducedMotion;
      const visualChanged =
        !areStopsEqual(
          prev.colorStops ?? AURORA_CONFIG.colorStops,
          nextProps.colorStops ?? AURORA_CONFIG.colorStops,
        ) ||
        prev.amplitude !== nextProps.amplitude ||
        prev.blend !== nextProps.blend ||
        prev.height !== nextProps.height ||
        prev.scale !== nextProps.scale ||
        prev.glow !== nextProps.glow ||
        prev.brightness !== nextProps.brightness ||
        prev.layers !== nextProps.layers ||
        prev.opacity !== nextProps.opacity;
      const timeChanged =
        prev.time !== nextProps.time || prev.speed !== nextProps.speed;
      const lifecycleChanged =
        prev.paused !== nextProps.paused || prevReduced !== nextReducedMotion;

      currentProps = nextProps;
      prefersReducedMotion = nextReducedMotion;

      if (visualChanged) {
        configDirty = true;
      }
      if (lifecycleChanged) {
        if (nextProps.paused) {
          pauseLoop();
        } else {
          wake();
        }
      } else if (
        (visualChanged || timeChanged) &&
        prefersReducedMotion &&
        !nextProps.paused
      ) {
        wake();
      }
    },

    resize(newW, newH, currentDpr, nextIsMobile) {
      const mobileChanged = nextIsMobile !== isMobile;
      if (
        newW === view.width &&
        newH === view.height &&
        !mobileChanged &&
        currentDpr === lastDpr
      ) {
        return;
      }
      view.width = newW;
      view.height = newH;
      isMobile = nextIsMobile;
      lastDpr = currentDpr;
      const resized = syncOffscreenSize(canvas, newW, newH, currentDpr);
      if (resized || mobileChanged) {
        configDirty = true;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      if (
        !isContextLost &&
        !gl.isContextLost() &&
        (!currentProps.paused || state.reveal > 0)
      ) {
        render();
      }
      wake();
    },

    setPointer(x, y) {
      if (
        prefersReducedMotion ||
        (currentProps.mouseInteraction ?? AURORA_CONFIG.mouseInteraction) ===
          false
      ) {
        return;
      }
      pointer.x = x;
      pointer.y = y;
      const wasInside = pointer.inside;
      pointer.inside = x >= 0 && y >= 0 && x <= view.width && y <= view.height;
      if (pointer.inside && !wasInside) {
        state.px = (x - view.width / 2) / Math.max(1, view.height);
        state.py = y / Math.max(1, view.height);
      }
      wake();
    },

    leavePointer() {
      if (!pointer.inside) return;
      pointer.inside = false;
      if (!prefersReducedMotion) {
        wake();
      }
    },

    setHidden(hidden) {
      isHidden = hidden;
      if (hidden) {
        pauseLoop();
      } else {
        needsReanchor = true;
        wake();
      }
    },

    dispose() {
      pauseLoop();
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("webglcontextrestored", handleContextRestored);
      if (quadData.vao) gl.deleteVertexArray(quadData.vao);
      if (quadData.buffer) gl.deleteBuffer(quadData.buffer);
      if (programData) gl.deleteProgram(programData.program);
      loseContextExt?.loseContext();
    },
  };
}

let engine: WorkerEngine | null = null;

workerScope.onmessage = (event: MessageEvent<AuroraWorkerInMessage>) => {
  const msg = event.data;
  switch (msg.type) {
    case "init": {
      engine?.dispose();
      engine = createWorkerEngine(
        msg.canvas,
        msg.width,
        msg.height,
        msg.dpr,
        msg.isMobile,
        msg.props,
        msg.prefersReducedMotion,
        msg.hidden,
      );
      break;
    }
    case "props":
      engine?.updateProps(msg.props, msg.prefersReducedMotion);
      break;
    case "resize":
      engine?.resize(msg.width, msg.height, msg.dpr, msg.isMobile);
      break;
    case "pointer":
      engine?.setPointer(msg.x, msg.y);
      break;
    case "pointerLeave":
      engine?.leavePointer();
      break;
    case "visibility":
      engine?.setHidden(msg.hidden);
      break;
    case "dispose":
      engine?.dispose();
      engine = null;
      break;
  }
};

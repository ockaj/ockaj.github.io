export interface AuroraSerializableProps {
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

export type AuroraWorkerInMessage =
  | {
      type: "init";
      canvas: OffscreenCanvas;
      width: number;
      height: number;
      dpr: number;
      isMobile: boolean;
      props: AuroraSerializableProps;
      prefersReducedMotion: boolean;
      hidden: boolean;
    }
  | {
      type: "props";
      props: AuroraSerializableProps;
      prefersReducedMotion: boolean;
    }
  | {
      type: "resize";
      width: number;
      height: number;
      dpr: number;
      isMobile: boolean;
    }
  | {
      type: "pointer";
      x: number;
      y: number;
    }
  | {
      type: "pointerLeave";
    }
  | {
      type: "visibility";
      hidden: boolean;
    }
  | {
      type: "dispose";
    };

export type AuroraWorkerOutMessage =
  { type: "fallback" } | { type: "contextLost" } | { type: "contextRestored" };

export interface AuroraWorkerController {
  syncProps: (
    props: AuroraSerializableProps,
    prefersReducedMotion: boolean,
  ) => void;
  resize: (
    width: number,
    height: number,
    dpr: number,
    isMobile: boolean,
  ) => void;
  dispose: () => void;
}

const WORKER_TERMINATE_FALLBACK_MS = 100;

function canUseOffscreenAurora(canvas: HTMLCanvasElement): boolean {
  return (
    typeof Worker !== "undefined" &&
    typeof canvas.transferControlToOffscreen === "function"
  );
}

function shouldTrackPointer(
  props: AuroraSerializableProps,
  prefersReducedMotion: boolean,
): boolean {
  return !prefersReducedMotion && props.mouseInteraction !== false;
}

export function createAuroraWorkerController({
  canvas,
  width,
  height,
  dpr,
  isMobile,
  props,
  prefersReducedMotion,
  onContextLost,
  onContextRestored,
}: Readonly<{
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr: number;
  isMobile: boolean;
  props: AuroraSerializableProps;
  prefersReducedMotion: boolean;
  onContextLost: () => void;
  onContextRestored: () => void;
}>): AuroraWorkerController | null {
  if (!canUseOffscreenAurora(canvas)) {
    return null;
  }

  let worker: Worker;
  try {
    worker = new Worker(new URL("./auroraWorker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    return null;
  }

  let offscreen: OffscreenCanvas;
  try {
    offscreen = canvas.transferControlToOffscreen();
  } catch {
    worker.terminate();
    return null;
  }

  let disposed = false;
  let pointerRafId = 0;
  let pendingX = 0;
  let pendingY = 0;
  let hasPendingPointer = false;
  let pointerListenersAttached = false;
  let terminateTimerId: number | null = null;
  let currentProps = props;
  let currentReducedMotion = prefersReducedMotion;

  const post = (msg: AuroraWorkerInMessage, transfer?: Transferable[]) => {
    if (disposed) return;
    if (transfer) {
      worker.postMessage(msg, transfer);
    } else {
      worker.postMessage(msg);
    }
  };

  const flushPointer = () => {
    pointerRafId = 0;
    if (!hasPendingPointer || disposed) return;
    hasPendingPointer = false;
    post({ type: "pointer", x: pendingX, y: pendingY });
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
    if (!shouldTrackPointer(currentProps, currentReducedMotion)) {
      return;
    }
    post({ type: "pointerLeave" });
  };

  const onVisibilityChange = () => {
    post({ type: "visibility", hidden: document.hidden });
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

  const teardownAll = (terminateImmediately: boolean) => {
    if (disposed) return;
    disposed = true;
    detachPointerListeners();
    document.removeEventListener("visibilitychange", onVisibilityChange);
    worker.onmessage = null;
    worker.onerror = null;

    if (terminateImmediately) {
      if (terminateTimerId !== null) {
        window.clearTimeout(terminateTimerId);
        terminateTimerId = null;
      }
      worker.terminate();
      return;
    }

    try {
      worker.postMessage({ type: "dispose" } satisfies AuroraWorkerInMessage);
      terminateTimerId = window.setTimeout(() => {
        terminateTimerId = null;
        worker.terminate();
      }, WORKER_TERMINATE_FALLBACK_MS);
    } catch {
      worker.terminate();
    }
  };

  worker.onmessage = (event: MessageEvent<AuroraWorkerOutMessage>) => {
    if (disposed) return;
    const msg = event.data;
    if (msg.type === "fallback") {
      canvas.style.opacity = "0";
      teardownAll(true);
      onContextLost();
    } else if (msg.type === "contextLost") {
      canvas.style.opacity = "0";
      onContextLost();
    } else if (msg.type === "contextRestored") {
      canvas.style.opacity = "1";
      onContextRestored();
    }
  };

  worker.onerror = () => {
    if (disposed) return;
    canvas.style.opacity = "0";
    teardownAll(true);
    onContextLost();
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  syncPointerListeners();

  post(
    {
      type: "init",
      canvas: offscreen,
      width,
      height,
      dpr,
      isMobile,
      props,
      prefersReducedMotion,
      hidden: document.hidden,
    },
    [offscreen],
  );

  return {
    syncProps(nextProps, nextReducedMotion) {
      if (disposed) return;
      currentProps = nextProps;
      currentReducedMotion = nextReducedMotion;
      syncPointerListeners();
      post({
        type: "props",
        props: nextProps,
        prefersReducedMotion: nextReducedMotion,
      });
    },
    resize(nextW, nextH, nextDpr, nextIsMobile) {
      if (disposed) return;
      post({
        type: "resize",
        width: nextW,
        height: nextH,
        dpr: nextDpr,
        isMobile: nextIsMobile,
      });
    },
    dispose() {
      teardownAll(false);
    },
  };
}

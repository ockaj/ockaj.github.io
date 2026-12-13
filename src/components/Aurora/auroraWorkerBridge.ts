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
  | { type: "fallback" }
  | { type: "contextLost" }
  | { type: "contextRestored" };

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

function canUseOffscreenAurora(canvas: HTMLCanvasElement): boolean {
  return (
    typeof Worker !== "undefined" &&
    typeof canvas.transferControlToOffscreen === "function"
  );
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
  let offscreen: OffscreenCanvas;
  try {
    offscreen = canvas.transferControlToOffscreen();
    worker = new Worker(new URL("./auroraWorker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    return null;
  }

  let disposed = false;
  let pointerRafId = 0;
  let pendingX = 0;
  let pendingY = 0;
  let hasPendingPointer = false;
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

  worker.onmessage = (event: MessageEvent<AuroraWorkerOutMessage>) => {
    if (disposed) return;
    const msg = event.data;
    if (msg.type === "fallback" || msg.type === "contextLost") {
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
    onContextLost();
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
      currentReducedMotion ||
      currentProps.mouseInteraction === false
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
    post({ type: "pointerLeave" });
  };

  const onVisibilityChange = () => {
    post({ type: "visibility", hidden: document.hidden });
  };

  document.addEventListener("visibilitychange", onVisibilityChange);
  window.addEventListener("pointermove", onPointerMove, { passive: true });
  window.addEventListener("pointerdown", onPointerMove, { passive: true });
  document.documentElement.addEventListener("pointerleave", onPointerLeave, {
    passive: true,
  });
  window.addEventListener("blur", onPointerLeave, { passive: true });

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
      currentProps = nextProps;
      currentReducedMotion = nextReducedMotion;
      post({
        type: "props",
        props: nextProps,
        prefersReducedMotion: nextReducedMotion,
      });
    },
    resize(nextW, nextH, nextDpr, nextIsMobile) {
      post({
        type: "resize",
        width: nextW,
        height: nextH,
        dpr: nextDpr,
        isMobile: nextIsMobile,
      });
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (pointerRafId) {
        cancelAnimationFrame(pointerRafId);
        pointerRafId = 0;
      }
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerdown", onPointerMove);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerLeave,
      );
      window.removeEventListener("blur", onPointerLeave);
      try {
        worker.postMessage({ type: "dispose" } satisfies AuroraWorkerInMessage);
      } catch {
        // Worker may already be terminated
      }
      worker.terminate();
    },
  };
}

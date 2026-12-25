import { createAuroraGlEngine, type AuroraGlEngine } from "./auroraGlEngine";
import type {
  AuroraWorkerInMessage,
  AuroraWorkerOutMessage,
} from "./auroraWorkerBridge";

interface AuroraWorkerScope {
  onmessage: ((event: MessageEvent<AuroraWorkerInMessage>) => void) | null;
  postMessage: (message: AuroraWorkerOutMessage) => void;
  requestAnimationFrame: (callback: (time: number) => void) => number;
  cancelAnimationFrame: (id: number) => void;
  close: () => void;
}

const workerScope = globalThis as unknown as AuroraWorkerScope;

let engine: AuroraGlEngine | null = null;

workerScope.onmessage = (event: MessageEvent<AuroraWorkerInMessage>) => {
  const msg = event.data;
  switch (msg.type) {
    case "init": {
      engine?.dispose();
      engine = createAuroraGlEngine({
        canvas: msg.canvas,
        width: msg.width,
        height: msg.height,
        dpr: msg.dpr,
        isMobile: msg.isMobile,
        props: msg.props,
        prefersReducedMotion: msg.prefersReducedMotion,
        hidden: msg.hidden,
        scheduler: {
          requestAnimationFrame: (cb) => workerScope.requestAnimationFrame(cb),
          cancelAnimationFrame: (id) => workerScope.cancelAnimationFrame(id),
        },
        onFallback: () => {
          workerScope.postMessage({ type: "fallback" });
        },
        onContextLost: () => {
          workerScope.postMessage({ type: "contextLost" });
        },
        onContextRestored: () => {
          workerScope.postMessage({ type: "contextRestored" });
        },
      });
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
      workerScope.close();
      break;
  }
};

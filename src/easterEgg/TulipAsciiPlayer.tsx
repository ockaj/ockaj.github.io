import { useEffect, useEffectEvent, useRef, useState } from "react";
import { TULIP_CONFIG, TULIP_B64, TULIP_CB64 } from "./tulipData";
import { useResizeObserver } from "../hooks/useResizeObserver";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { cn } from "cn";

interface TulipAsciiPlayerProps {
  className?: string;
}

const TINT_FRAME_BYTES = TULIP_CONFIG.cw * TULIP_CONFIG.ch * 3;
const charRatioCache = new Map<string, number>();

interface DecodedTulipCache {
  frames: string[];
  tintBytes: Uint8Array;
  frameCount: number;
}

let decodedTulipPromise: Promise<DecodedTulipCache> | null = null;

function decodeTint(rgb: Uint8Array, imageData: ImageData): void {
  const d = imageData.data;
  const n = rgb.length / 3;
  for (let i = 0; i < n; i++) {
    d[i * 4] = rgb[i * 3];
    d[i * 4 + 1] = rgb[i * 3 + 1];
    d[i * 4 + 2] = rgb[i * 3 + 2];
    d[i * 4 + 3] = 255;
  }
}

async function inflate(b64: string): Promise<Uint8Array> {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  if (!("DecompressionStream" in window)) {
    throw new Error("DecompressionStream is unavailable in this browser.");
  }
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

function measureCharRatio(fontFamily: string): number {
  if (typeof document === "undefined") return 0.6;
  const cached = charRatioCache.get(fontFamily);
  if (cached !== undefined) return cached;
  const probe = document.createElement("span");
  probe.textContent = "M";
  probe.style.cssText = `position:absolute;visibility:hidden;font:100px/1 ${fontFamily}`;
  document.body.appendChild(probe);
  const ratio = probe.getBoundingClientRect().width / 100;
  probe.remove();
  const resolved = ratio > 0 ? ratio : 0.6;
  charRatioCache.set(fontFamily, resolved);
  return resolved;
}

function loadTulipData(): Promise<DecodedTulipCache> {
  if (!decodedTulipPromise) {
    decodedTulipPromise = Promise.all([inflate(TULIP_B64), inflate(TULIP_CB64)])
      .then(([asciiBytes, tintBytes]) => {
        const text = new TextDecoder().decode(asciiBytes);
        const frames = text.split(String.fromCharCode(30));
        const frameCount = Math.floor(tintBytes.length / TINT_FRAME_BYTES);
        return { frames, tintBytes, frameCount };
      })
      .catch((err: unknown) => {
        decodedTulipPromise = null;
        throw err;
      });
  }
  return decodedTulipPromise;
}

export default function TulipAsciiPlayer({
  className = "",
}: Readonly<TulipAsciiPlayerProps>) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const preRef = useRef<HTMLPreElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [status, setStatus] = useState<"loading" | "ready" | "error">(
    "loading",
  );
  const isLoading = status === "loading";
  const hasError = status === "error";
  const prefersReducedMotion = usePrefersReducedMotion();

  const framesRef = useRef<string[]>([]);
  const tintBytesRef = useRef<Uint8Array | null>(null);
  const tintFrameCountRef = useRef(0);
  const imgsRef = useRef<(ImageData | undefined)[]>([]);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);
  const animFrameIdRef = useRef<number | null>(null);
  const shownFrameRef = useRef(-1);
  const startTimeRef = useRef(0);

  function fit() {
    const pre = preRef.current;
    const container = containerRef.current;
    if (!pre || !container) return;

    const boxW = container.clientWidth || window.innerWidth;
    const boxH = container.clientHeight || window.innerHeight;
    const style = getComputedStyle(pre);
    const charRatio = measureCharRatio(style.fontFamily);

    // Fit within both width and height so flowers are never clipped
    const sizeByWidth = boxW / (TULIP_CONFIG.cols * charRatio);
    const sizeByHeight = boxH / TULIP_CONFIG.rows;
    const targetFontSize = Math.max(1, Math.min(sizeByHeight, sizeByWidth));

    pre.style.fontSize = `${targetFontSize}px`;
  }

  const onFit = useEffectEvent(fit);

  useResizeObserver(containerRef, fit);

  useEffect(() => {
    let isCancelled = false;

    loadTulipData()
      .then((data) => {
        if (!isCancelled) {
          framesRef.current = data.frames;
          tintBytesRef.current = data.tintBytes;
          tintFrameCountRef.current = data.frameCount;
          imgsRef.current = new Array<ImageData | undefined>(data.frameCount);
          ctxRef.current = canvasRef.current?.getContext("2d") ?? null;
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!isCancelled) {
          setStatus("error");
        }
      });

    return () => {
      isCancelled = true;
    };
  }, []);

  // Continuous animation loop (or static final frame for reduced motion)
  useEffect(() => {
    if (status !== "ready") return;

    onFit();

    const frames = framesRef.current;
    const tintBytes = tintBytesRef.current;
    const tintFrameCount = tintFrameCountRef.current;
    const imgs = imgsRef.current;
    const ctx = ctxRef.current;
    const pre = preRef.current;

    if (!frames.length || !pre) {
      return;
    }

    const paintTintFrame = (frameIdx: number) => {
      if (!ctx || !tintBytes || frameIdx >= tintFrameCount) return;
      let img = imgs[frameIdx];
      if (!img) {
        img = ctx.createImageData(TULIP_CONFIG.cw, TULIP_CONFIG.ch);
        decodeTint(
          tintBytes.subarray(
            frameIdx * TINT_FRAME_BYTES,
            (frameIdx + 1) * TINT_FRAME_BYTES,
          ),
          img,
        );
        imgs[frameIdx] = img;
      }
      ctx.putImageData(img, 0, 0);
    };

    if (prefersReducedMotion) {
      const staticIdx = frames.length - 1;
      pre.textContent = frames[staticIdx];
      paintTintFrame(staticIdx);
      shownFrameRef.current = staticIdx;
      return;
    }

    startTimeRef.current = performance.now();
    shownFrameRef.current = -1;

    function renderLoop(now: number) {
      if (document.hidden) {
        animFrameIdRef.current = null;
        return;
      }
      if (frames.length > 0 && pre) {
        const frameIdx =
          Math.floor(((now - startTimeRef.current) / 1000) * TULIP_CONFIG.fps) %
          frames.length;

        if (frameIdx !== shownFrameRef.current) {
          pre.textContent = frames[frameIdx];
          paintTintFrame(frameIdx);
          shownFrameRef.current = frameIdx;
        }
      }
      animFrameIdRef.current = requestAnimationFrame(renderLoop);
    }

    const handleVisibilityChange = () => {
      if (document.hidden) {
        if (animFrameIdRef.current !== null) {
          cancelAnimationFrame(animFrameIdRef.current);
          animFrameIdRef.current = null;
        }
      } else if (animFrameIdRef.current === null) {
        animFrameIdRef.current = requestAnimationFrame(renderLoop);
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    if (!document.hidden) {
      animFrameIdRef.current = requestAnimationFrame(renderLoop);
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (animFrameIdRef.current !== null) {
        cancelAnimationFrame(animFrameIdRef.current);
        animFrameIdRef.current = null;
      }
    };
  }, [status, prefersReducedMotion]);

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex size-full items-end justify-center overflow-hidden select-none",
        className,
      )}
    >
      {isLoading ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 text-text-primary">
          <div className="size-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
          <span className="font-body text-sm font-medium tracking-wide text-muted">
            Pripravujem kytičku...
          </span>
        </div>
      ) : null}

      {hasError ? (
        <div className="absolute inset-0 flex items-center justify-center px-6 text-center">
          <span className="font-body text-sm text-muted">
            Nepodarilo sa načítať animáciu.
          </span>
        </div>
      ) : null}

      <div
        className={cn(
          "relative isolate flex items-end justify-center bg-black transition-opacity duration-300 contain-layout",
          isLoading || hasError ? "opacity-0" : "opacity-100",
        )}
      >
        <pre
          ref={preRef}
          aria-hidden="true"
          translate="no"
          className="notranslate m-0 block font-mono leading-none tracking-normal text-white select-none"
          style={{ width: "max-content" }}
        />
        <canvas
          ref={canvasRef}
          width={TULIP_CONFIG.cw}
          height={TULIP_CONFIG.ch}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 size-full mix-blend-multiply"
        />
      </div>
    </div>
  );
}

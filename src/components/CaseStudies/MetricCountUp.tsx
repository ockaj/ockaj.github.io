import { useEffect, useRef } from "react";
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  type AnimationPlaybackControls,
} from "motion/react";
import { EASE } from "../../utils/springConfig";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";

interface MetricCountUpProps {
  value: string;
}

const NUMERIC_REGEX = /[-+]?\d[\d,]*(?:\.\d+)?/;
const WHOLE_FORMATTER = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});
const DECIMAL_FORMATTER = new Intl.NumberFormat(undefined, {
  minimumFractionDigits: 1,
  maximumFractionDigits: 2,
});

// Shared observer pool keyed by rootMargin (matches react-intersection-observer pooling).
// Each observer unobserves targets immediately on entry and disconnects once empty.
const DEFAULT_ROOT_MARGIN = "0px 0px -40px 0px";

interface ObserverPoolEntry {
  observer: IntersectionObserver;
  callbacks: Map<Element, () => void>;
}

const observerPool = new Map<string, ObserverPoolEntry>();

function getObserverEntry(rootMargin: string): ObserverPoolEntry | null {
  if (typeof IntersectionObserver === "undefined") return null;
  const existing = observerPool.get(rootMargin);
  if (existing) return existing;

  const callbacks = new Map<Element, () => void>();
  const observer = new IntersectionObserver(
    (entries, obs) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const callback = callbacks.get(entry.target);
        callbacks.delete(entry.target);
        obs.unobserve(entry.target);
        callback?.();
      }
      if (callbacks.size === 0) {
        obs.disconnect();
        observerPool.delete(rootMargin);
      }
    },
    { rootMargin },
  );

  const poolEntry: ObserverPoolEntry = { observer, callbacks };
  observerPool.set(rootMargin, poolEntry);
  return poolEntry;
}

function observeOnceInView(
  element: Element,
  onEnter: () => void,
  rootMargin = DEFAULT_ROOT_MARGIN,
): () => void {
  const poolEntry = getObserverEntry(rootMargin);
  if (!poolEntry) {
    onEnter();
    return () => {};
  }
  poolEntry.callbacks.set(element, onEnter);
  poolEntry.observer.observe(element);
  return () => {
    poolEntry.callbacks.delete(element);
    poolEntry.observer.unobserve(element);
    if (
      poolEntry.callbacks.size === 0 &&
      observerPool.get(rootMargin) === poolEntry
    ) {
      poolEntry.observer.disconnect();
      observerPool.delete(rootMargin);
    }
  };
}

function formatMetric(
  current: number,
  isWhole: boolean,
  prefix: string,
  suffix: string,
): string {
  const formatted = isWhole
    ? WHOLE_FORMATTER.format(Math.round(current))
    : DECIMAL_FORMATTER.format(current);
  return `${prefix}${formatted}${suffix}`;
}

function MetricCountUp({ value }: Readonly<MetricCountUpProps>) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const count = useMotionValue(0);

  const numericPart = NUMERIC_REGEX.exec(value);
  const cleanedTarget = numericPart ? numericPart[0].replace(/,/g, "") : "";
  const target = cleanedTarget ? parseFloat(cleanedTarget) : NaN;
  const hasNumeric = Boolean(numericPart) && !Number.isNaN(target);

  const startIndex = numericPart ? value.indexOf(numericPart[0]) : 0;
  const prefix = numericPart ? value.substring(0, startIndex) : "";
  const suffix = numericPart
    ? value.substring(startIndex + numericPart[0].length)
    : "";
  const isWhole = hasNumeric && target % 1 === 0;

  useMotionValueEvent(count, "change", (latest) => {
    if (!textRef.current || !hasNumeric) return;
    textRef.current.textContent = formatMetric(latest, isWhole, prefix, suffix);
  });

  useEffect(() => {
    if (!hasNumeric) return;
    if (prefersReducedMotion) {
      count.set(target);
      if (textRef.current) {
        textRef.current.textContent = value;
      }
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    let controls: AnimationPlaybackControls | null = null;
    const stopObserving = observeOnceInView(el, () => {
      controls = animate(count, target, {
        duration: 0.8,
        ease: EASE.out,
      });
    });

    return () => {
      stopObserving();
      controls?.stop();
    };
  }, [count, hasNumeric, prefersReducedMotion, target, value]);

  if (!hasNumeric) {
    return <span ref={containerRef}>{value}</span>;
  }

  const initialText = prefersReducedMotion
    ? value
    : formatMetric(0, isWhole, prefix, suffix);

  return (
    <span ref={containerRef} className="relative inline-block tabular-nums">
      <span className="sr-only">{value}</span>
      {/* Reserve final width in flow to guarantee zero layout shift during count-up */}
      <span aria-hidden="true" className="invisible">
        {value}
      </span>
      <span ref={textRef} aria-hidden="true" className="absolute inset-0">
        {initialText}
      </span>
    </span>
  );
}

export default MetricCountUp;

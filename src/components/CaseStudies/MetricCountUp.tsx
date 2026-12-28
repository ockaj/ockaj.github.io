import { useEffect, useRef } from "react";
import {
  animate,
  useMotionValue,
  useMotionValueEvent,
  type AnimationPlaybackControls,
} from "motion/react";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { SPRING } from "../../utils/springConfig";

interface MetricCountUpProps {
  value: string;
}

const NUMERIC_REGEX = /[-+]?\d[\d,]*(?:\.\d+)?/;
const COMMA_REGEX = /,/g;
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

interface AnimatedMetricCountUpProps {
  value: string;
  target: number;
  prefix: string;
  suffix: string;
  isWhole: boolean;
}

function AnimatedMetricCountUp({
  value,
  target,
  prefix,
  suffix,
  isWhole,
}: Readonly<AnimatedMetricCountUpProps>) {
  const containerRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);
  const lastTextRef = useRef<string | null>(null);
  const lastRoundedRef = useRef<number | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();
  const count = useMotionValue(0);

  useMotionValueEvent(count, "change", (latest) => {
    const el = textRef.current;
    if (!el) return;
    if (isWhole) {
      const rounded = Math.round(latest);
      if (rounded === lastRoundedRef.current) return;
      lastRoundedRef.current = rounded;
    }
    const nextText = formatMetric(latest, isWhole, prefix, suffix);
    if (nextText === lastTextRef.current) return;
    lastTextRef.current = nextText;
    el.textContent = nextText;
  });

  useEffect(() => {
    if (prefersReducedMotion) {
      count.set(target);
      lastTextRef.current = value;
      lastRoundedRef.current = isWhole ? Math.round(target) : null;
      if (textRef.current) {
        textRef.current.textContent = value;
      }
      return;
    }

    const el = containerRef.current;
    if (!el) return;

    count.set(0);
    lastTextRef.current = null;
    lastRoundedRef.current = null;

    const countUpSpring =
      Math.abs(target) >= 100 ? SPRING.countUpLarge : SPRING.countUp;
    let controls: AnimationPlaybackControls | null = null;
    const stopObserving = observeOnceInView(el, () => {
      controls = animate(count, target, countUpSpring);
    });

    return () => {
      stopObserving();
      controls?.stop();
    };
  }, [count, isWhole, prefersReducedMotion, target, value]);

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

function MetricCountUp({ value }: Readonly<MetricCountUpProps>) {
  const numericPart = NUMERIC_REGEX.exec(value);
  const cleanedTarget = numericPart
    ? numericPart[0].replace(COMMA_REGEX, "")
    : "";
  const target = cleanedTarget ? parseFloat(cleanedTarget) : NaN;
  const shouldAnimate =
    Boolean(numericPart) && !Number.isNaN(target) && Math.abs(target) > 2;

  if (!shouldAnimate || !numericPart) {
    return <span>{value}</span>;
  }

  const startIndex = numericPart.index;
  const prefix = value.substring(0, startIndex);
  const suffix = value.substring(startIndex + numericPart[0].length);
  const isWhole = target % 1 === 0;

  return (
    <AnimatedMetricCountUp
      value={value}
      target={target}
      prefix={prefix}
      suffix={suffix}
      isWhole={isWhole}
    />
  );
}

export default MetricCountUp;

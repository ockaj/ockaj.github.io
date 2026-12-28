import {
  startTransition,
  useState,
  useEffect,
  useLayoutEffect,
  useEffectEvent,
  useRef,
  type ReactNode,
} from "react";
import { m } from "motion/react";
import { BoneSuspense } from "boneyard-js/react";
import type { SnapshotConfig } from "boneyard-js";
import { cn } from "cn";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { getSkeletonStyle, type BonesName } from "../utils/bonesHelper";
import { isBoneyardBuild } from "../utils/boneyard";
import { useAppStore } from "../store/useAppStore";
import type { SectionId } from "../constants/sections";
import {
  REDUCED_MOTION_TRANSITION,
  SECTION_ANIMATE,
  SECTION_VIEWPORT,
  SECTION_TRANSITION,
} from "../utils/motionVariants";
import { getConnectionRootMargin } from "../utils/connection";
import { resolveSectionFromHash } from "../utils/sectionResolution";
import { ErrorBoundary } from "./ErrorBoundary";
import { StaticGlass } from "./LiquidGlass/StaticGlass";
import { LiquidGlassButton } from "./LiquidGlass/Button";

interface LazySectionProps {
  id: SectionId;
  header: ReactNode;
  headerClassName?: string;
  bonesName: BonesName;
  children: ReactNode;
  snapshotConfig?: SnapshotConfig;
}

const DEFAULT_SNAPSHOT_CONFIG: SnapshotConfig = {
  excludeSelectors: ["[data-no-skeleton]"],
};

const INITIAL_STYLE_MOTION = { opacity: 0, y: 20 };
const INITIAL_STYLE_REDUCED = { opacity: 0, y: 0 };

const handleSectionReload = (): void => {
  window.location.reload();
};

const SECTION_ERROR_FALLBACK = (
  <div className="px-6 md:px-10 lg:px-16">
    <StaticGlass
      as="div"
      roundedClass="rounded-2xl"
      className="flex flex-col items-center justify-center gap-4 p-8 text-center"
    >
      <p className="text-sm text-muted">
        This section could not be loaded. Check your connection and try again.
      </p>
      <LiquidGlassButton
        blur={false}
        onClick={handleSectionReload}
        className="p-optical-compact-3"
        ariaLabel="Reload page"
      >
        Reload page
      </LiquidGlassButton>
    </StaticGlass>
  </div>
);

type SectionLoadPhase = "idle" | "loading" | "ready";

function transitionToLoading(prev: SectionLoadPhase): SectionLoadPhase {
  return prev === "idle" ? "loading" : prev;
}

function isInitialTarget(id: string): boolean {
  if (isBoneyardBuild()) return true;
  if (typeof window === "undefined") return false;
  if (typeof IntersectionObserver === "undefined") return true;
  try {
    const target = resolveSectionFromHash(window.location.hash);
    return target === id;
  } catch {
    return false;
  }
}

function getInitialLoadPhase(id: string): SectionLoadPhase {
  if (isBoneyardBuild()) return "ready";
  return isInitialTarget(id) ? "loading" : "idle";
}

function SuspenseContentBoundary({
  onReady,
  children,
}: Readonly<{
  onReady: () => void;
  children: ReactNode;
}>) {
  const notifyReady = useEffectEvent(onReady);

  useLayoutEffect(() => {
    notifyReady();
  }, []);

  return children;
}

function LazySection({
  id,
  header,
  headerClassName,
  bonesName,
  children,
  snapshotConfig = DEFAULT_SNAPSHOT_CONFIG,
}: Readonly<LazySectionProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  let initialStyle = INITIAL_STYLE_MOTION;
  if (isBoneyardBuild()) {
    initialStyle = SECTION_ANIMATE;
  } else if (prefersReducedMotion) {
    initialStyle = INITIAL_STYLE_REDUCED;
  }
  const sectionTransition = prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : SECTION_TRANSITION;

  const [loadPhase, setLoadPhase] = useState<SectionLoadPhase>(() =>
    getInitialLoadPhase(id),
  );
  const isLoading = useAppStore((state) => state.isLoading);
  const hasLoaded = loadPhase !== "idle";
  const isContentReady = loadPhase === "ready";
  const sectionRef = useRef<HTMLElement | null>(null);

  const handleContentReady = () => {
    setLoadPhase("ready");
  };

  useEffect(() => {
    if (hasLoaded || isLoading) return;

    const el = sectionRef.current;
    if (!el) return;

    const rootMargin = getConnectionRootMargin();

    const beginLoading = () => {
      startTransition(() => {
        setLoadPhase(transitionToLoading);
      });
    };

    if (useAppStore.getState().activeSection === id) {
      beginLoading();
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry?.isIntersecting) {
          observer.disconnect();
          beginLoading();
        }
      },
      { rootMargin },
    );

    observer.observe(el);

    const unsubscribe = useAppStore.subscribe((state) => {
      if (state.activeSection === id) {
        beginLoading();
      }
    });

    return () => {
      observer.disconnect();
      unsubscribe();
    };
  }, [id, hasLoaded, isLoading]);

  const containerStyle = isContentReady
    ? undefined
    : getSkeletonStyle(bonesName);

  return (
    <section
      id={id}
      ref={sectionRef}
      className="overflow-x-clip bg-transparent pt-16 md:pt-24"
    >
      <div className="mx-auto max-w-300">
        <m.div
          initial={initialStyle}
          whileInView={SECTION_ANIMATE}
          viewport={SECTION_VIEWPORT}
          transition={sectionTransition}
          className={cn(
            "relative z-30 px-6 md:px-10 lg:px-16",
            headerClassName,
          )}
        >
          {header}
        </m.div>
        <m.div
          initial={initialStyle}
          whileInView={SECTION_ANIMATE}
          viewport={SECTION_VIEWPORT}
          transition={sectionTransition}
          style={containerStyle}
          className={cn(
            !isContentReady &&
              "min-h-(--skeleton-min-h-mob) overflow-anchor-none md:min-h-(--skeleton-min-h-tab) lg:min-h-(--skeleton-min-h-desk) xl:min-h-(--skeleton-min-h-wide)",
          )}
        >
          {hasLoaded ? (
            <ErrorBoundary
              fallback={SECTION_ERROR_FALLBACK}
              onError={handleContentReady}
            >
              <BoneSuspense name={bonesName} snapshotConfig={snapshotConfig}>
                <SuspenseContentBoundary onReady={handleContentReady}>
                  {children}
                </SuspenseContentBoundary>
              </BoneSuspense>
            </ErrorBoundary>
          ) : null}
        </m.div>
      </div>
    </section>
  );
}

export default LazySection;

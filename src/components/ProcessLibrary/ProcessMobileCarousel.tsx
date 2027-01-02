import {
  useDeferredValue,
  useEffect,
  useEffectEvent,
  useRef,
  useState,
} from "react";
import {
  m,
  useMotionValue,
  inView,
  animate,
  frame,
  cancelFrame,
  type MotionValue,
} from "motion/react";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import {
  PROCESS_TOPICS,
  type ProcessItem,
  type ProcessTopic,
  type ProcessViewMode,
} from "../../data/processItems";
import { useResizeObserver } from "../../hooks/useResizeObserver";
import { SPRING } from "../../utils/springConfig";
import { isBoneyardBuild } from "../../utils/boneyard";
import ProcessCardHeader from "./ProcessCardHeader";
import ProcessVariantStage from "./ProcessVariantStage";
import { useProcessStore } from "../../store/useProcessStore";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";

interface ProcessMobileSlideProps {
  topic: ProcessTopic;
  idx: number;
  setLightboxItem: (item: ProcessItem) => void;
  slidesByTopicId: Map<number, HTMLDivElement>;
  nudgeX?: MotionValue<number>;
}

const handleSlideViewModeChange = (topicId: number, mode: ProcessViewMode) => {
  useProcessStore.getState().setViewMode(topicId, mode);
};

function ProcessMobileSlide({
  topic,
  idx,
  setLightboxItem,
  slidesByTopicId,
  nudgeX,
}: Readonly<ProcessMobileSlideProps>) {
  const cardViewMode = useProcessStore(
    (state) => state.viewModes[topic.id] ?? "source",
  );
  const deferredViewMode = useDeferredValue(cardViewMode);

  const attachSlideRef = (node: HTMLDivElement | null) => {
    if (node) {
      slidesByTopicId.set(topic.id, node);
    } else {
      slidesByTopicId.delete(topic.id);
    }
  };

  const slideCard = (
    <StaticGlass
      as="div"
      roundedClass="rounded-2xl"
      className="size-full flex-col items-stretch justify-start p-5 text-left sm:p-7 md:p-8"
      innerClassName="flex flex-col flex-1 min-h-0"
    >
      <ProcessCardHeader
        topicId={topic.id}
        title={topic.title}
        viewMode={cardViewMode}
        onViewModeChange={handleSlideViewModeChange}
        isMobile
      />

      {/* Zero-Unmount Layer Staged Content */}
      <ProcessVariantStage
        topic={topic}
        activeViewMode={deferredViewMode}
        setLightboxItem={setLightboxItem}
        isPriority={idx === 0}
        badges={false}
      />
    </StaticGlass>
  );

  return (
    <div
      ref={attachSlideRef}
      data-topic-id={topic.id}
      data-no-skeleton={idx > 0 ? "" : undefined}
      className="carousel-slide-scroll w-full min-w-0 shrink-0 basis-full snap-center snap-always"
    >
      {nudgeX ? (
        <m.div style={{ x: nudgeX }} className="flex size-full flex-col">
          {slideCard}
        </m.div>
      ) : (
        <div className="flex size-full flex-col">{slideCard}</div>
      )}
    </div>
  );
}

function getTargetScrollOffset(
  container: HTMLElement,
  slidesByTopicId: ReadonlyMap<number, HTMLDivElement>,
  topicId: number,
): number | null {
  const targetSlide = slidesByTopicId.get(topicId);
  if (!targetSlide) return null;

  return Math.max(
    0,
    targetSlide.offsetLeft -
      (container.clientWidth - targetSlide.offsetWidth) / 2,
  );
}

function syncSlideMetrics(
  container: HTMLElement,
  slidesByTopicId: ReadonlyMap<number, HTMLDivElement>,
  centers: Map<number, number>,
  targets: Map<number, number>,
): void {
  const containerWidth = container.clientWidth;
  centers.clear();
  targets.clear();
  for (const [topicId, slide] of slidesByTopicId) {
    const width = slide.offsetWidth;
    if (width > 0) {
      const left = slide.offsetLeft;
      centers.set(topicId, left + width / 2);
      targets.set(topicId, Math.max(0, left - (containerWidth - width) / 2));
    }
  }
}

function findClosestTopicId(
  centers: ReadonlyMap<number, number>,
  containerCenter: number,
): number {
  let closestTopicId = -1;
  let minDistance = Infinity;
  for (const [topicId, slideCenter] of centers) {
    const dist = Math.abs(slideCenter - containerCenter);
    if (dist < minDistance) {
      minDistance = dist;
      closestTopicId = topicId;
    }
  }
  return closestTopicId;
}

function useMobileCarouselScrollTracking({
  containerRef,
  slidesByTopicId,
  slideCenters,
  slideTargets,
  isProgrammaticScrollRef,
  scrollEndTimeoutRef,
  isUserScrollingRef,
  interruptNudge,
}: Readonly<{
  containerRef: React.RefObject<HTMLDivElement | null>;
  slidesByTopicId: Map<number, HTMLDivElement>;
  slideCenters: Map<number, number>;
  slideTargets: Map<number, number>;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  scrollEndTimeoutRef: React.RefObject<number | null>;
  isUserScrollingRef: React.RefObject<boolean>;
  interruptNudge: () => void;
}>) {
  const scrollIdleTimeoutRef = useRef<number | null>(null);
  const isScrollReadScheduledRef = useRef(false);
  const onInterruptNudge = useEffectEvent(interruptNudge);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const supportsScrollEnd = "onscrollend" in window;
    syncSlideMetrics(container, slidesByTopicId, slideCenters, slideTargets);

    const resetProgrammaticScroll = () => {
      isProgrammaticScrollRef.current = false;
      if (scrollEndTimeoutRef.current !== null) {
        window.clearTimeout(scrollEndTimeoutRef.current);
        scrollEndTimeoutRef.current = null;
      }
    };

    const clearScrollIdleTimeout = () => {
      if (scrollIdleTimeoutRef.current !== null) {
        window.clearTimeout(scrollIdleTimeoutRef.current);
        scrollIdleTimeoutRef.current = null;
      }
    };

    const updateActiveTopic = () => {
      const viewportWidth = container.clientWidth;
      if (viewportWidth === 0) return;
      if (slideCenters.size === 0) {
        syncSlideMetrics(
          container,
          slidesByTopicId,
          slideCenters,
          slideTargets,
        );
      }
      const closestTopicId = findClosestTopicId(
        slideCenters,
        container.scrollLeft + viewportWidth / 2,
      );

      if (
        closestTopicId !== -1 &&
        useProcessStore.getState().activeTopicId !== closestTopicId
      ) {
        useProcessStore.getState().selectTopic(closestTopicId);
      }
    };

    const flushScrollRead = () => {
      isScrollReadScheduledRef.current = false;
      updateActiveTopic();
    };

    const cancelScheduledScrollRead = () => {
      if (isScrollReadScheduledRef.current) {
        isScrollReadScheduledRef.current = false;
        cancelFrame(flushScrollRead);
      }
    };

    const handleScrollEnd = () => {
      clearScrollIdleTimeout();
      if (isProgrammaticScrollRef.current) {
        resetProgrammaticScroll();
        isUserScrollingRef.current = false;
        return;
      }
      cancelScheduledScrollRead();
      updateActiveTopic();
      isUserScrollingRef.current = false;
    };

    const handleScroll = () => {
      if (isProgrammaticScrollRef.current) return;
      onInterruptNudge();
      isUserScrollingRef.current = true;

      if (!supportsScrollEnd) {
        clearScrollIdleTimeout();
        scrollIdleTimeoutRef.current = window.setTimeout(handleScrollEnd, 160);
      }

      if (isScrollReadScheduledRef.current) return;
      isScrollReadScheduledRef.current = true;
      frame.read(flushScrollRead);
    };

    const handleProgrammaticScrollInterruption = () => {
      onInterruptNudge();
      resetProgrammaticScroll();
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    if (supportsScrollEnd) {
      container.addEventListener("scrollend", handleScrollEnd, {
        passive: true,
      });
    }
    container.addEventListener(
      "pointerdown",
      handleProgrammaticScrollInterruption,
      {
        passive: true,
      },
    );

    return () => {
      container.removeEventListener("scroll", handleScroll);
      container.removeEventListener("scrollend", handleScrollEnd);
      container.removeEventListener(
        "pointerdown",
        handleProgrammaticScrollInterruption,
      );
      clearScrollIdleTimeout();
      if (scrollEndTimeoutRef.current !== null) {
        window.clearTimeout(scrollEndTimeoutRef.current);
        scrollEndTimeoutRef.current = null;
      }
      cancelScheduledScrollRead();
    };
  }, [
    containerRef,
    slidesByTopicId,
    slideCenters,
    slideTargets,
    isProgrammaticScrollRef,
    scrollEndTimeoutRef,
    isUserScrollingRef,
  ]);
}

function alignCarouselToTopic(params: {
  container: HTMLDivElement | null;
  slidesByTopicId: ReadonlyMap<number, HTMLDivElement>;
  slideTargets: ReadonlyMap<number, number>;
  topicId: number;
  isInitial: boolean;
  isInstant: boolean;
  prefersReducedMotion: boolean;
  isProgrammaticScrollRef: React.RefObject<boolean>;
  isUserScrollingRef: React.RefObject<boolean>;
  scrollEndTimeoutRef: React.RefObject<number | null>;
  onInterruptNudge: () => void;
}): void {
  const {
    container,
    slidesByTopicId,
    slideTargets,
    topicId,
    isInitial,
    isInstant,
    prefersReducedMotion,
    isProgrammaticScrollRef,
    isUserScrollingRef,
    scrollEndTimeoutRef,
    onInterruptNudge,
  } = params;

  if (topicId !== PROCESS_TOPICS[0].id) {
    onInterruptNudge();
  }

  if (!isInitial && !isInstant && isUserScrollingRef.current) {
    return;
  }

  if (!container) return;

  const targetOffset =
    slideTargets.get(topicId) ??
    getTargetScrollOffset(container, slidesByTopicId, topicId);
  if (
    targetOffset === null ||
    Math.abs(container.scrollLeft - targetOffset) <= 2
  ) {
    return;
  }

  const useInstant = isInitial || isInstant || prefersReducedMotion;
  isProgrammaticScrollRef.current = true;
  container.scrollTo({
    left: targetOffset,
    behavior: useInstant ? "instant" : "smooth",
  });

  if (scrollEndTimeoutRef.current !== null) {
    window.clearTimeout(scrollEndTimeoutRef.current);
  }
  scrollEndTimeoutRef.current = window.setTimeout(
    () => {
      isProgrammaticScrollRef.current = false;
      scrollEndTimeoutRef.current = null;
    },
    useInstant ? 50 : 500,
  );
}

interface ProcessMobileCarouselProps {
  onOpenLightbox: (item: ProcessItem) => void;
}

function ProcessMobileCarousel({
  onOpenLightbox,
}: Readonly<ProcessMobileCarouselProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [slidesByTopicId] = useState(() => new Map<number, HTMLDivElement>());
  const [slideCenters] = useState(() => new Map<number, number>());
  const [slideTargets] = useState(() => new Map<number, number>());
  const isProgrammaticScrollRef = useRef(false);
  const scrollEndTimeoutRef = useRef<number | null>(null);
  const isUserScrollingRef = useRef(false);

  // Initial swipe affordance entrance nudge
  const nudgeX = useMotionValue(0);
  const hasNudgedRef = useRef(false);
  const stopInViewRef = useRef<(() => void) | null>(null);
  const nudgeTimeoutRef = useRef<number | null>(null);

  const clearPendingNudgeTimer = () => {
    if (nudgeTimeoutRef.current !== null) {
      window.clearTimeout(nudgeTimeoutRef.current);
      nudgeTimeoutRef.current = null;
    }
  };

  const stopNudgeObserver = () => {
    stopInViewRef.current?.();
    stopInViewRef.current = null;
  };

  const interruptNudge = () => {
    hasNudgedRef.current = true;
    clearPendingNudgeTimer();
    stopNudgeObserver();
    if (nudgeX.get() !== 0) {
      animate(nudgeX, 0, SPRING.exit);
    } else {
      nudgeX.stop();
    }
  };

  const onInterruptNudge = useEffectEvent(interruptNudge);

  useEffect(() => {
    if (useProcessStore.getState().activeTopicId !== PROCESS_TOPICS[0].id) {
      onInterruptNudge();
      return;
    }
    const container = containerRef.current;
    if (
      !container ||
      isBoneyardBuild() ||
      prefersReducedMotion ||
      hasNudgedRef.current
    ) {
      return;
    }

    let cancelled = false;
    const stopInView = inView(
      container,
      () => {
        if (cancelled || hasNudgedRef.current) {
          stopNudgeObserver();
          return;
        }
        clearPendingNudgeTimer();
        nudgeTimeoutRef.current = window.setTimeout(() => {
          nudgeTimeoutRef.current = null;
          if (
            cancelled ||
            hasNudgedRef.current ||
            useProcessStore.getState().activeTopicId !== PROCESS_TOPICS[0].id ||
            (containerRef.current && containerRef.current.scrollLeft > 2)
          ) {
            return;
          }
          hasNudgedRef.current = true;
          stopNudgeObserver();

          animate(nudgeX, -22, {
            ...SPRING.nudge,
            onComplete: () => {
              if (!cancelled) {
                animate(nudgeX, 0, SPRING.nudge);
              }
            },
          });
        }, 550);

        return () => {
          clearPendingNudgeTimer();
        };
      },
      { amount: 0.35 },
    );
    stopInViewRef.current = stopInView;

    return () => {
      cancelled = true;
      if (nudgeTimeoutRef.current !== null) {
        window.clearTimeout(nudgeTimeoutRef.current);
        nudgeTimeoutRef.current = null;
      }
      stopNudgeObserver();
      nudgeX.stop();
      if (nudgeX.get() !== 0) {
        nudgeX.set(0);
      }
    };
  }, [prefersReducedMotion, nudgeX]);

  // Smoothly scroll the snap container when activeTopicId changes externally
  useEffect(() => {
    const syncTopic = (
      topicId: number,
      isInitial: boolean,
      isInstant: boolean,
    ) => {
      alignCarouselToTopic({
        container: containerRef.current,
        slidesByTopicId,
        slideTargets,
        topicId,
        isInitial,
        isInstant,
        prefersReducedMotion,
        isProgrammaticScrollRef,
        isUserScrollingRef,
        scrollEndTimeoutRef,
        onInterruptNudge,
      });
    };

    syncTopic(useProcessStore.getState().activeTopicId, true, true);

    const unsubscribe = useProcessStore.subscribe((state, prevState) => {
      if (state.activeTopicId !== prevState.activeTopicId) {
        syncTopic(
          state.activeTopicId,
          false,
          state.lastScrollBehavior === "instant",
        );
      }
    });

    return () => {
      unsubscribe();
      if (scrollEndTimeoutRef.current !== null) {
        window.clearTimeout(scrollEndTimeoutRef.current);
        scrollEndTimeoutRef.current = null;
      }
    };
  }, [prefersReducedMotion, slidesByTopicId, slideTargets]);

  // Re-align active topic when container width changes (e.g. window resize or becoming visible)
  useResizeObserver(containerRef, (entry) => {
    if (entry.contentRect.width <= 0) return;
    const container = containerRef.current;
    if (!container) return;

    syncSlideMetrics(container, slidesByTopicId, slideCenters, slideTargets);

    const currentTopicId = useProcessStore.getState().activeTopicId;
    const targetOffset =
      slideTargets.get(currentTopicId) ??
      getTargetScrollOffset(container, slidesByTopicId, currentTopicId);
    if (
      targetOffset !== null &&
      Math.abs(container.scrollLeft - targetOffset) > 2
    ) {
      container.scrollTo({
        left: targetOffset,
        behavior: "instant",
      });
    }
  });

  useMobileCarouselScrollTracking({
    containerRef,
    slidesByTopicId,
    slideCenters,
    slideTargets,
    isProgrammaticScrollRef,
    scrollEndTimeoutRef,
    isUserScrollingRef,
    interruptNudge,
  });

  return (
    <div className="col-span-1 flex w-full min-w-0 flex-col justify-center">
      <div className="flex w-full flex-col">
        <div
          ref={containerRef}
          className="no-scrollbar relative -mx-6 flex touch-pan-xy snap-x snap-mandatory gap-4 overflow-x-auto px-9 py-2 sm:-mx-10 sm:gap-6 sm:px-14"
        >
          {PROCESS_TOPICS.map((topic, idx) => (
            <ProcessMobileSlide
              key={topic.id}
              topic={topic}
              idx={idx}
              setLightboxItem={onOpenLightbox}
              slidesByTopicId={slidesByTopicId}
              nudgeX={!prefersReducedMotion && idx <= 1 ? nudgeX : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default ProcessMobileCarousel;

import { useEffect, useEffectEvent, useRef } from "react";
import {
  m,
  useMotionValue,
  useInView,
  animate,
  type MotionValue,
} from "motion/react";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import {
  PROCESS_TOPICS,
  type ProcessItem,
  type ProcessTopic,
  type ProcessViewMode,
} from "../../data/processItems";
import { cn } from "cn";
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
  prefersReducedMotion: boolean;
  setLightboxItem: (item: ProcessItem) => void;
  slideRef: (node: HTMLDivElement | null) => void;
  nudgeX?: MotionValue<number>;
}

const handleSlideViewModeChange = (topicId: number, mode: ProcessViewMode) => {
  useProcessStore.getState().setViewMode(topicId, mode);
};

function ProcessMobileSlide({
  topic,
  idx,
  prefersReducedMotion,
  setLightboxItem,
  slideRef,
  nudgeX,
}: Readonly<ProcessMobileSlideProps>) {
  const isActive = useProcessStore((state) => state.activeTopicId === topic.id);
  const cardViewMode = useProcessStore(
    (state) => state.viewModes[topic.id] ?? "source",
  );

  let motionClass = "opacity-100 [transform:scale(1)]";
  if (!isActive) {
    motionClass = prefersReducedMotion
      ? "opacity-65"
      : "opacity-65 [transform:scale(0.96)]";
  }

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
        activeViewMode={cardViewMode}
        setLightboxItem={setLightboxItem}
        isPriority={idx === 0}
        badges={false}
      />
    </StaticGlass>
  );

  return (
    <div
      ref={slideRef}
      data-topic-id={topic.id}
      data-no-skeleton={idx > 0 ? "" : undefined}
      className={cn(
        "w-full min-w-0 shrink-0 basis-full origin-center snap-center snap-always",
        prefersReducedMotion
          ? "transition-opacity duration-200 ease-out"
          : "transition-slide duration-300 ease-quint-out",
        motionClass,
      )}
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

interface ProcessMobileCarouselProps {
  onOpenLightbox: (item: ProcessItem) => void;
}

function ProcessMobileCarousel({
  onOpenLightbox,
}: Readonly<ProcessMobileCarouselProps>) {
  const activeTopicId = useProcessStore((state) => state.activeTopicId);
  const prefersReducedMotion = usePrefersReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const slidesByTopicIdRef = useRef(new Map<number, HTMLDivElement>());
  const isProgrammaticScrollRef = useRef(false);
  const scrollEndTimeoutRef = useRef<number | null>(null);
  const scrollIdleTimeoutRef = useRef<number | null>(null);
  const isUserScrollingRef = useRef(false);
  const scrollFrameRef = useRef<number | null>(null);
  const isInitialMountRef = useRef(true);

  // Initial swipe affordance entrance nudge
  const nudgeX = useMotionValue(0);
  const isInView = useInView(containerRef, {
    once: true,
    amount: 0.35,
  });
  const hasNudgedRef = useRef(false);

  const onInterruptNudge = useEffectEvent(() => {
    hasNudgedRef.current = true;
    nudgeX.stop();
    if (nudgeX.get() !== 0) {
      nudgeX.set(0);
    }
  });

  useEffect(() => {
    if (activeTopicId !== PROCESS_TOPICS[0].id) {
      onInterruptNudge();
      return;
    }
    if (
      isBoneyardBuild() ||
      !isInView ||
      prefersReducedMotion ||
      hasNudgedRef.current
    ) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      if (
        hasNudgedRef.current ||
        (containerRef.current && containerRef.current.scrollLeft > 2)
      ) {
        return;
      }
      hasNudgedRef.current = true;

      animate(nudgeX, -28, {
        duration: 0.22,
        ease: "easeOut",
        onComplete: () => {
          animate(nudgeX, 0, SPRING.nudge);
        },
      });
    }, 400);

    return () => {
      window.clearTimeout(timeoutId);
      nudgeX.stop();
      if (nudgeX.get() !== 0) {
        nudgeX.set(0);
      }
    };
  }, [activeTopicId, isInView, prefersReducedMotion, nudgeX]);

  // Smoothly scroll the snap container when activeTopicId changes externally
  useEffect(() => {
    const isInitial = isInitialMountRef.current;
    isInitialMountRef.current = false;

    // Ignore topic changes that were reported internally by carousel scrolling
    if (
      !isInitial &&
      (isProgrammaticScrollRef.current || isUserScrollingRef.current)
    ) {
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    const targetOffset = getTargetScrollOffset(
      container,
      slidesByTopicIdRef.current,
      activeTopicId,
    );
    if (
      targetOffset === null ||
      Math.abs(container.scrollLeft - targetOffset) <= 2
    ) {
      return;
    }

    isProgrammaticScrollRef.current = true;
    container.scrollTo({
      left: targetOffset,
      behavior: isInitial || prefersReducedMotion ? "instant" : "smooth",
    });

    if (scrollEndTimeoutRef.current !== null) {
      window.clearTimeout(scrollEndTimeoutRef.current);
    }
    scrollEndTimeoutRef.current = window.setTimeout(
      () => {
        isProgrammaticScrollRef.current = false;
        scrollEndTimeoutRef.current = null;
      },
      isInitial ? 50 : 500,
    );

    return () => {
      if (scrollEndTimeoutRef.current !== null) {
        window.clearTimeout(scrollEndTimeoutRef.current);
        scrollEndTimeoutRef.current = null;
      }
    };
  }, [activeTopicId, prefersReducedMotion]);

  // Re-align active topic when container width changes (e.g. window resize or becoming visible)
  useResizeObserver(containerRef, (entry) => {
    if (entry.contentRect.width <= 0) return;
    const container = containerRef.current;
    if (!container) return;

    const currentTopicId = useProcessStore.getState().activeTopicId;
    const targetOffset = getTargetScrollOffset(
      container,
      slidesByTopicIdRef.current,
      currentTopicId,
    );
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

  // Track the nearest slide during scrolling without reading layout on every raw event.
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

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
      const containerRect = container.getBoundingClientRect();
      if (containerRect.width === 0) return;
      const containerCenter = containerRect.left + containerRect.width / 2;

      let closestTopicId = -1;
      let minDistance = Infinity;
      for (const [topicId, slide] of slidesByTopicIdRef.current) {
        const slideRect = slide.getBoundingClientRect();
        const slideCenter = slideRect.left + slideRect.width / 2;
        const dist = Math.abs(slideCenter - containerCenter);
        if (dist < minDistance) {
          minDistance = dist;
          closestTopicId = topicId;
        }
      }

      if (closestTopicId !== -1) {
        useProcessStore.getState().selectTopic(closestTopicId);
      }
    };

    const handleScrollEnd = () => {
      clearScrollIdleTimeout();
      if (isProgrammaticScrollRef.current) {
        resetProgrammaticScroll();
        isUserScrollingRef.current = false;
        return;
      }
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
      updateActiveTopic();
      isUserScrollingRef.current = false;
    };

    const handleScroll = () => {
      if (isProgrammaticScrollRef.current) return;
      onInterruptNudge();
      isUserScrollingRef.current = true;

      // Fallback settle timer for browsers/WebViews where scrollend may not fire
      clearScrollIdleTimeout();
      scrollIdleTimeoutRef.current = window.setTimeout(handleScrollEnd, 160);

      if (scrollFrameRef.current !== null) return;

      scrollFrameRef.current = window.requestAnimationFrame(() => {
        scrollFrameRef.current = null;
        updateActiveTopic();
      });
    };

    const handleProgrammaticScrollInterruption = () => {
      onInterruptNudge();
      resetProgrammaticScroll();
    };

    container.addEventListener("scroll", handleScroll, { passive: true });
    container.addEventListener("scrollend", handleScrollEnd, { passive: true });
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
      if (scrollFrameRef.current !== null) {
        window.cancelAnimationFrame(scrollFrameRef.current);
        scrollFrameRef.current = null;
      }
    };
  }, []);

  return (
    <div className="col-span-1 flex w-full min-w-0 flex-col justify-center">
      <div className="flex w-full flex-col">
        <div
          ref={containerRef}
          className="-webkit-overflow-scrolling-touch relative -mx-6 flex [touch-action:pan-x_pan-y] snap-x snap-mandatory scrollbar-none gap-4 overflow-x-auto px-9 py-2 sm:-mx-10 sm:gap-6 sm:px-14 [&::-webkit-scrollbar]:hidden"
        >
          {PROCESS_TOPICS.map((topic, idx) => (
            <ProcessMobileSlide
              key={topic.id}
              topic={topic}
              idx={idx}
              setLightboxItem={onOpenLightbox}
              prefersReducedMotion={prefersReducedMotion}
              slideRef={(node) => {
                if (node) {
                  slidesByTopicIdRef.current.set(topic.id, node);
                } else {
                  slidesByTopicIdRef.current.delete(topic.id);
                }
              }}
              nudgeX={!prefersReducedMotion && idx <= 1 ? nudgeX : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

export default ProcessMobileCarousel;

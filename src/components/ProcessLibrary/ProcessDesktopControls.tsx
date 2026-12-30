import {
  startTransition,
  useRef,
  useEffectEvent,
  useLayoutEffect,
  useState,
} from "react";
import { m, AnimatePresence, type Variants } from "motion/react";
import { Tabs, Tab } from "../LiquidGlass/Tabs";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { ChevronDown } from "../Icons";
import { PROCESS_TOPICS } from "../../data/processItems";
import { cn } from "cn";
import {
  useProcessStore,
  getProcessTopicIndex,
} from "../../store/useProcessStore";
import { useResizeObserver } from "../../hooks/useResizeObserver";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { SPRING } from "../../utils/springConfig";
import { REDUCED_MOTION_TRANSITION } from "../../utils/motionVariants";

const PAGE_SIZE = 10;

const SHOW_MORE_VARIANTS: Variants = {
  exit: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    scale: prefersReducedMotion ? 1 : 0.96,
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.exit,
  }),
};

const handleSelectTopic = (id: number) => {
  useProcessStore.getState().selectTopic(id);
};

function ProcessDesktopControls() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const activeTopicId = useProcessStore((state) => state.activeTopicId);
  const activeIndex = getProcessTopicIndex(activeTopicId);
  const containerRef = useRef<HTMLDivElement>(null);

  const [visibleCount, setVisibleCount] = useState(() =>
    Math.max(PAGE_SIZE, activeIndex + 1),
  );

  const effectiveVisibleCount = Math.max(visibleCount, activeIndex + 1);

  const visibleTopics = PROCESS_TOPICS.slice(0, effectiveVisibleCount);

  const hasMore = effectiveVisibleCount < PROCESS_TOPICS.length;

  const handleShowMore = () => {
    startTransition(() => {
      setVisibleCount((prev) =>
        Math.min(
          Math.max(prev, activeIndex + 1) + PAGE_SIZE,
          PROCESS_TOPICS.length,
        ),
      );
    });
  };

  const checkOverflow = () => {
    const el = containerRef.current;
    if (!el) return;
    const overflowing = el.scrollHeight > el.clientHeight;
    const nextValue = overflowing ? "true" : "false";
    if (el.dataset.overflow !== nextValue) {
      el.dataset.overflow = nextValue;
    }
  };

  const onCheckOverflow = useEffectEvent(checkOverflow);

  useLayoutEffect(() => {
    onCheckOverflow();
  }, [effectiveVisibleCount]);

  useResizeObserver(containerRef, checkOverflow);

  return (
    <div className="flex w-full flex-col justify-center lg:col-span-5">
      <div className="relative w-full">
        <m.div
          ref={containerRef}
          layoutScroll
          className="no-scrollbar process-tabs-mask -mx-4 max-h-140 overflow-y-auto px-4 py-6"
        >
          <Tabs
            value={activeTopicId}
            onChange={handleSelectTopic}
            layoutId="active-process-highlight"
            orientation="vertical"
            variant="segmented"
            roundedClass="rounded-2xl"
            aria-label="Process topics"
            className="flex w-full flex-col justify-center gap-2.5"
          >
            {visibleTopics.map((topic, idx) => {
              const isActive = activeTopicId === topic.id;
              return (
                <Tab
                  key={topic.id}
                  id={`tab-${topic.id}`}
                  value={topic.id}
                  aria-controls={isActive ? `tabpanel-${topic.id}` : undefined}
                  className={cn(
                    "group relative flex w-full cursor-pointer items-center gap-3.5 rounded-2xl px-7 py-4.5 text-left transition-colors duration-200 select-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset",
                    isActive
                      ? "font-medium text-text-primary"
                      : "text-muted hover:text-text-primary",
                  )}
                >
                  <span
                    className={cn(
                      "relative z-10 min-w-5 font-body text-sm tabular-nums transition-colors duration-200",
                      isActive
                        ? "font-bold text-accent"
                        : "font-medium text-muted/60 group-hover:text-muted",
                    )}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>

                  <div className="relative z-10">
                    <span className="process-tab-label block font-body text-base font-semibold text-balance whitespace-normal transition-transform duration-300">
                      {topic.title}
                    </span>
                    <p className="process-tab-label mt-0.5 text-sm text-muted/90 tabular-nums transition-transform duration-300">
                      {topic.metrics ?? topic.category}
                    </p>
                  </div>
                </Tab>
              );
            })}
          </Tabs>

          <AnimatePresence custom={prefersReducedMotion}>
            {hasMore ? (
              <m.div
                layout={prefersReducedMotion ? false : "position"}
                key="show-more-button"
                custom={prefersReducedMotion}
                variants={SHOW_MORE_VARIANTS}
                exit="exit"
                className="flex justify-center pt-3"
              >
                <LiquidGlassButton
                  type="button"
                  onClick={handleShowMore}
                  roundedClass="rounded-full"
                  className="group/more-btn control-min-h flex cursor-pointer items-center justify-center p-optical-compact-2.5 text-sm font-semibold whitespace-nowrap text-text-primary transition-colors pill-icon-end"
                >
                  <span className="flex items-center gap-1.5">
                    <span>
                      Show more ({PROCESS_TOPICS.length - effectiveVisibleCount}{" "}
                      remaining)
                    </span>
                    <ChevronDown
                      size={14}
                      aria-hidden="true"
                      className="shrink-0 transition-transform duration-300 ease-out group-hover/more-btn:translate-y-0.5 motion-reduce:transform-none motion-reduce:transition-none"
                    />
                  </span>
                </LiquidGlassButton>
              </m.div>
            ) : null}
          </AnimatePresence>
        </m.div>
      </div>
    </div>
  );
}

export default ProcessDesktopControls;

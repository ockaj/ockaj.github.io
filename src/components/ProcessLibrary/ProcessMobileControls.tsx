import {
  useEffect,
  useRef,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cancelFrame, frame, m, type Process } from "motion/react";
import { InteractiveGlass } from "../LiquidGlass/Glass";
import { handleToolbarKeyDown } from "../../utils/toolbarKeyboard";
import { PROCESS_TOPICS } from "../../data/processItems";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { SPRING } from "../../utils/springConfig";
import {
  useProcessStore,
  selectActiveIndex,
} from "../../store/useProcessStore";

const SCRUB_THRESHOLD_PX = 8;
/** Step per dot in % of active dot width: (size-7 1.75rem + gap-0.5 0.125rem) / size-2 0.5rem = 375% */
const DOT_STEP_PERCENT = 375;

function getClampedTopicIndex(
  clientX: number,
  rect: DOMRect,
  count: number,
): number {
  if (count <= 1 || rect.width <= 0) return 0;
  const ratio = (clientX - rect.left) / rect.width;
  return Math.max(0, Math.min(count - 1, Math.floor(ratio * count)));
}

function ProcessMobileControls() {
  const activeIndex = useProcessStore(selectActiveIndex);
  const prefersReducedMotion = usePrefersReducedMotion();

  const trackRef = useRef<HTMLDivElement | null>(null);
  const pointerDownXRef = useRef<number | null>(null);
  const pointerTypeRef = useRef<string>("mouse");
  const isScrubbingRef = useRef(false);
  const rectRef = useRef<DOMRect | null>(null);
  const lastScrubIndexRef = useRef(activeIndex);
  const pendingClientXRef = useRef<number | null>(null);
  const readProcessRef = useRef<Process | null>(null);
  const updateProcessRef = useRef<Process | null>(null);
  const suppressClickRef = useRef(false);

  const count = PROCESS_TOPICS.length;

  const cancelPendingFrames = () => {
    if (readProcessRef.current) {
      cancelFrame(readProcessRef.current);
      readProcessRef.current = null;
    }
    if (updateProcessRef.current) {
      cancelFrame(updateProcessRef.current);
      updateProcessRef.current = null;
    }
    pendingClientXRef.current = null;
  };

  const resetPointerState = () => {
    cancelPendingFrames();
    pointerDownXRef.current = null;
    isScrubbingRef.current = false;
    rectRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (readProcessRef.current) {
        cancelFrame(readProcessRef.current);
        readProcessRef.current = null;
      }
      if (updateProcessRef.current) {
        cancelFrame(updateProcessRef.current);
        updateProcessRef.current = null;
      }
    };
  }, []);

  const flushScrubUpdate = () => {
    updateProcessRef.current = null;
    const clientX = pendingClientXRef.current;
    const rect = rectRef.current;
    pendingClientXRef.current = null;
    if (clientX === null || !rect || count <= 1) return;

    const nextIndex = getClampedTopicIndex(clientX, rect, count);
    if (nextIndex !== lastScrubIndexRef.current) {
      lastScrubIndexRef.current = nextIndex;
      useProcessStore
        .getState()
        .selectTopic(PROCESS_TOPICS[nextIndex].id, { instant: true });
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (count === 0) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;

    cancelPendingFrames();
    suppressClickRef.current = false;
    pointerDownXRef.current = e.clientX;
    pointerTypeRef.current = e.pointerType;
    isScrubbingRef.current = false;
    lastScrubIndexRef.current = activeIndex;
    rectRef.current = null;

    readProcessRef.current = frame.read(() => {
      readProcessRef.current = null;
      if (trackRef.current) {
        rectRef.current = trackRef.current.getBoundingClientRect();
      }
    });

    if (e.currentTarget.setPointerCapture) {
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const startX = pointerDownXRef.current;
    if (startX === null || count <= 1) return;

    if (!isScrubbingRef.current) {
      if (Math.abs(e.clientX - startX) < SCRUB_THRESHOLD_PX) return;
      isScrubbingRef.current = true;
    }

    pendingClientXRef.current = e.clientX;
    if (!updateProcessRef.current) {
      updateProcessRef.current = frame.update(flushScrubUpdate);
    }
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const startX = pointerDownXRef.current;
    const rect =
      rectRef.current ?? trackRef.current?.getBoundingClientRect() ?? null;
    const wasScrubbing = isScrubbingRef.current;
    const pointerType = pointerTypeRef.current;

    if (
      e.currentTarget.hasPointerCapture &&
      e.currentTarget.hasPointerCapture(e.pointerId)
    ) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    resetPointerState();

    if (startX === null || !rect || count === 0) return;

    if (wasScrubbing) {
      suppressClickRef.current = true;
      const finalIndex = getClampedTopicIndex(e.clientX, rect, count);
      if (finalIndex !== lastScrubIndexRef.current) {
        lastScrubIndexRef.current = finalIndex;
        useProcessStore
          .getState()
          .selectTopic(PROCESS_TOPICS[finalIndex].id, { instant: true });
      }
      return;
    }

    // iOS touch behavior: tapping leading or trailing side of the active dot steps ±1
    if (pointerType === "touch") {
      suppressClickRef.current = true;
      const slotWidth = rect.width / count;
      const activeSlotLeft = rect.left + activeIndex * slotWidth;
      const activeSlotRight = activeSlotLeft + slotWidth;

      if (e.clientX < activeSlotLeft) {
        useProcessStore.getState().selectPreviousTopic();
      } else if (e.clientX > activeSlotRight) {
        useProcessStore.getState().selectNextTopic();
      }
    }
  };

  const handlePointerCancel = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (
      e.currentTarget.hasPointerCapture &&
      e.currentTarget.hasPointerCapture(e.pointerId)
    ) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    resetPointerState();
  };

  const handleDotClick = (topicId: number) => {
    if (suppressClickRef.current) {
      suppressClickRef.current = false;
      return;
    }
    useProcessStore.getState().selectTopic(topicId);
  };

  let activeDot = null;
  if (count > 0) {
    const dotOffset = `${activeIndex * DOT_STEP_PERCENT}%`;
    activeDot = prefersReducedMotion ? (
      <span
        aria-hidden="true"
        style={{
          transform: `translateX(${dotOffset})`,
        }}
        className="pointer-events-none absolute top-1/2 left-2.5 -mt-1 size-2 rounded-full bg-text-primary shadow-sm"
      />
    ) : (
      <m.span
        aria-hidden="true"
        initial={false}
        animate={{ x: dotOffset }}
        transition={SPRING.highlight}
        className="pointer-events-none absolute top-1/2 left-2.5 -mt-1 size-2 rounded-full bg-text-primary shadow-sm"
      />
    );
  }

  return (
    <div
      role="toolbar"
      aria-label="Process navigation"
      onKeyDown={handleToolbarKeyDown}
      className="flex h-13 w-full items-center justify-center"
    >
      <InteractiveGlass
        as="div"
        role="group"
        aria-label="Process pages"
        roundedClass="rounded-full"
        springScale
        className="toolbar-h px-2.5"
        innerClassName="flex h-full items-center"
      >
        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className="relative flex h-full touch-none items-center gap-0.5 select-none"
        >
          {PROCESS_TOPICS.map((topic, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={topic.id}
                type="button"
                data-toolbar-item=""
                data-no-skeleton=""
                aria-label={`Show ${topic.title} (${index + 1} of ${count})`}
                aria-current={isActive ? "true" : undefined}
                onClick={() => handleDotClick(topic.id)}
                className="relative flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-full text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
              >
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-white/30 transition-colors duration-200 hover:bg-white/50"
                />
              </button>
            );
          })}
          {activeDot}
        </div>
      </InteractiveGlass>
    </div>
  );
}

export default ProcessMobileControls;

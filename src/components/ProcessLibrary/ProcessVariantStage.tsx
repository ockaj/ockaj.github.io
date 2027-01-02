import { useRef } from "react";
import { m } from "motion/react";
import { Maximize2 } from "../Icons";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { subscribeResizeObserver } from "../../hooks/useResizeObserver";
import { SPRING } from "../../utils/springConfig";
import { REDUCED_MOTION_TRANSITION } from "../../utils/motionVariants";
import { cn } from "cn";
import { prefetchImage } from "../../utils/quicklink";
import {
  PROCESS_CARD_IMAGE_SIZES,
  PROCESS_VIEW_MODES,
  getProcessItem,
  type ProcessItem,
  type ProcessTopic,
  type ProcessViewMode,
} from "../../data/processItems";

type ProcessVariant = ProcessTopic["source"];

interface ProcessVariantStageProps {
  topic: ProcessTopic;
  activeViewMode: ProcessViewMode;
  setLightboxItem: (item: ProcessItem) => void;
  isPriority?: boolean;
  badges?: boolean;
}

interface DiagramCanvasItemProps {
  title: string;
  variant: ProcessVariant;
  mode: ProcessViewMode;
  isSelected: boolean;
  isPriority: boolean;
  prefersReducedMotion: boolean;
  onOpen: (mode: ProcessViewMode) => void;
}

const STAGE_VISIBLE = { opacity: 1, x: 0 } as const;
const STAGE_HIDDEN_REDUCED = { opacity: 0, x: 0 } as const;
const CANVAS_HIDDEN_LEFT = { opacity: 0, x: -14 } as const;
const CANVAS_HIDDEN_RIGHT = { opacity: 0, x: 14 } as const;
const DETAILS_HIDDEN_LEFT = { opacity: 0, x: -10 } as const;
const DETAILS_HIDDEN_RIGHT = { opacity: 0, x: 10 } as const;

function DiagramCanvasItem({
  title,
  variant,
  mode,
  isSelected,
  isPriority,
  prefersReducedMotion,
  onOpen,
}: Readonly<DiagramCanvasItemProps>) {
  let hiddenTarget:
    | typeof STAGE_HIDDEN_REDUCED
    | typeof CANVAS_HIDDEN_LEFT
    | typeof CANVAS_HIDDEN_RIGHT = CANVAS_HIDDEN_LEFT;
  if (prefersReducedMotion) {
    hiddenTarget = STAGE_HIDDEN_REDUCED;
  } else if (mode === "optimized") {
    hiddenTarget = CANVAS_HIDDEN_RIGHT;
  }
  const activeStageSpring = isSelected ? SPRING.stage : SPRING.stageExit;
  const stageTransition = prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : activeStageSpring;

  const warmLightboxSvg = () => {
    prefetchImage(variant.image);
  };

  return (
    <m.div
      aria-hidden={!isSelected}
      inert={!isSelected}
      initial={false}
      animate={isSelected ? STAGE_VISIBLE : hiddenTarget}
      transition={stageTransition}
      className={cn(
        "col-start-1 row-start-1 flex size-full items-center justify-center",
        isSelected ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <button
        type="button"
        tabIndex={isSelected ? 0 : -1}
        className="flex size-full min-h-11 cursor-zoom-in items-center justify-center p-3 transition-transform duration-100 ease-out focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none active:scale-97 motion-reduce:transform-none motion-reduce:transition-none sm:p-5 md:p-6"
        onClick={() => onOpen(mode)}
        onPointerEnter={warmLightboxSvg}
        onFocus={warmLightboxSvg}
        onTouchStart={warmLightboxSvg}
        aria-label={`Zoom diagram: ${title}`}
      >
        <img
          src={variant.thumbnail}
          srcSet={variant.thumbnailSrcSet}
          sizes={PROCESS_CARD_IMAGE_SIZES}
          alt={title}
          width={variant.width}
          height={variant.height}
          className="notranslate pointer-events-none size-full rounded-lg object-contain transition-transform duration-300 ease-out select-none group-hover/canvas:scale-diagram-hover motion-reduce:transform-none motion-reduce:transition-none"
          translate="no"
          draggable={false}
          loading="eager"
          fetchPriority={isPriority && isSelected ? "auto" : "low"}
          decoding="async"
        />
      </button>
    </m.div>
  );
}

interface FooterDetailsItemProps {
  variant: ProcessVariant;
  mode: ProcessViewMode;
  isSelected: boolean;
  prefersReducedMotion: boolean;
  badges?: boolean;
}

const OVERFLOW_EPSILON_PX = 1;

function syncScrollableTabIndex(container: HTMLElement): void {
  const isOverflowing =
    container.scrollWidth > container.clientWidth + OVERFLOW_EPSILON_PX;

  if (isOverflowing) {
    if (container.getAttribute("tabindex") !== "0") {
      container.setAttribute("tabindex", "0");
    }
  } else if (container.hasAttribute("tabindex")) {
    container.removeAttribute("tabindex");
  }
}

interface ScrollableBadgeListProps {
  tags: readonly string[];
}

function ScrollableBadgeList({ tags }: Readonly<ScrollableBadgeListProps>) {
  const containerRef = useRef<HTMLDivElement>(null);

  const attachContainerRef = (container: HTMLDivElement | null) => {
    containerRef.current = container;
    if (!container) return;

    let isDisposed = false;
    const sync = () => {
      if (!isDisposed) {
        syncScrollableTabIndex(container);
      }
    };

    const unsubContainer = subscribeResizeObserver(container, sync);
    const rafId = requestAnimationFrame(sync);

    if (typeof document !== "undefined" && "fonts" in document) {
      void document.fonts.ready.then(sync);
    }

    return () => {
      isDisposed = true;
      cancelAnimationFrame(rafId);
      unsubContainer();
      containerRef.current = null;
    };
  };

  const attachContentRef = (content: HTMLDivElement | null) => {
    if (!content) return;

    const unsubContent = subscribeResizeObserver(content, () => {
      if (containerRef.current) {
        syncScrollableTabIndex(containerRef.current);
      }
    });

    return () => {
      unsubContent();
    };
  };

  return (
    <div className="relative w-full">
      <div
        ref={attachContainerRef}
        role="group"
        aria-label="Process tags"
        className="badge-scroll-mask flex w-full touch-pan-x flex-nowrap overflow-x-auto overscroll-x-contain p-0.5 select-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
      >
        <div
          ref={attachContentRef}
          className="flex w-max shrink-0 flex-nowrap items-center gap-2"
        >
          {tags.map((tag: string, index: number) => (
            <span
              key={tag}
              title={tag}
              className="inline-flex max-w-70 shrink-0 snap-start items-center gap-2 text-sm whitespace-nowrap text-muted/85 transition-colors hover:text-text-primary"
            >
              {index > 0 ? (
                <span aria-hidden="true" className="text-white/25 select-none">
                  /
                </span>
              ) : null}
              <span className="truncate">{tag}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function FooterDetailsItem({
  variant,
  mode,
  isSelected,
  prefersReducedMotion,
  badges = true,
}: Readonly<FooterDetailsItemProps>) {
  let hiddenTarget:
    | typeof STAGE_HIDDEN_REDUCED
    | typeof DETAILS_HIDDEN_LEFT
    | typeof DETAILS_HIDDEN_RIGHT = DETAILS_HIDDEN_LEFT;
  if (prefersReducedMotion) {
    hiddenTarget = STAGE_HIDDEN_REDUCED;
  } else if (mode === "optimized") {
    hiddenTarget = DETAILS_HIDDEN_RIGHT;
  }
  const activeDetailsSpring = isSelected
    ? SPRING.stageDelayed
    : SPRING.stageExit;
  const detailsTransition = prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : activeDetailsSpring;

  return (
    <m.div
      aria-hidden={!isSelected}
      inert={!isSelected}
      initial={false}
      animate={isSelected ? STAGE_VISIBLE : hiddenTarget}
      transition={detailsTransition}
      className={cn(
        "col-start-1 row-start-1 flex flex-col gap-1.5",
        isSelected ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <p className="text-sm font-medium text-muted/80">Operational insight</p>
      <p className="line-clamp-2 text-base leading-relaxed text-pretty text-text-primary/80">
        {variant.description}
      </p>
      {badges && variant.specTags && variant.specTags.length > 0 ? (
        <div className="pt-2.5">
          <ScrollableBadgeList tags={variant.specTags} />
        </div>
      ) : null}
    </m.div>
  );
}

function ProcessVariantStage({
  topic,
  activeViewMode,
  setLightboxItem,
  isPriority = false,
  badges = true,
}: Readonly<ProcessVariantStageProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();

  const openModeLightbox = (mode: ProcessViewMode) => {
    const item = getProcessItem(topic.id, mode);
    if (item) {
      setLightboxItem(item);
    }
  };

  return (
    <div
      data-no-skeleton=""
      className="flex w-full flex-1 flex-col justify-start contain-layout contain-style"
    >
      {/* Permanent Solid Blueprint Stage Canvas (Zero Ghosting & Zero Frame Pop) */}
      <div className="group/canvas relative mb-3 flex aspect-video min-h-0 w-full min-w-0 items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-white transition-colors duration-300 contain-paint select-none hover:border-white/25 sm:mb-5">
        <div className="relative grid size-full grid-cols-1 grid-rows-1">
          {PROCESS_VIEW_MODES.map(({ value: mode }) => (
            <DiagramCanvasItem
              key={mode}
              title={topic.title}
              variant={topic[mode]}
              mode={mode}
              isSelected={activeViewMode === mode}
              isPriority={isPriority}
              prefersReducedMotion={prefersReducedMotion}
              onOpen={openModeLightbox}
            />
          ))}
        </div>

        {/* Clean Single-Border Quick-Look Affordance (click passes through to full canvas button) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute right-2 bottom-2 z-10 inline-flex size-8 items-center justify-center rounded-full bg-neutral-900/80 text-white shadow-sm transition duration-150 ease-out group-hover/canvas:scale-105 group-hover/canvas:bg-neutral-900/92 motion-reduce:transform-none motion-reduce:transition-none sm:size-auto sm:gap-1.5 sm:rounded-lg sm:px-3 sm:py-1.5"
        >
          <Maximize2 size={14} className="shrink-0" />
          <span className="hidden text-sm font-medium sm:inline">Expand</span>
        </div>
      </div>

      {/* Footer Details Stack with 40ms Hierarchical Stagger */}
      <div className="relative grid w-full grid-cols-1 grid-rows-1">
        {PROCESS_VIEW_MODES.map(({ value: mode }) => (
          <FooterDetailsItem
            key={mode}
            variant={topic[mode]}
            mode={mode}
            isSelected={activeViewMode === mode}
            prefersReducedMotion={prefersReducedMotion}
            badges={badges}
          />
        ))}
      </div>
    </div>
  );
}

export default ProcessVariantStage;

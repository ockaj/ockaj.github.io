import { useRef } from "react";
import { m } from "motion/react";
import { Maximize2 } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { SPRING } from "../../utils/springConfig";
import { cn } from "cn";
import {
  getProcessItem,
  type ProcessTopic,
  type ProcessViewMode,
} from "../../data/processItems";

type ProcessVariant = ProcessTopic["source"];

interface ProcessVariantStageProps {
  topic: ProcessTopic;
  activeViewMode: ProcessViewMode;
  setLightboxItem: (item: {
    id: number;
    title: string;
    description: string;
    image: string;
    type: string;
  }) => void;
  isFirstSlide?: boolean;
  badges?: boolean;
}

const MODES = ["source", "optimized"] as const;
const SPRING_STAGE_DELAYED = { ...SPRING.stage, delay: 0.04 };

interface DiagramCanvasItemProps {
  topicId: number;
  variant: ProcessVariant;
  mode: ProcessViewMode;
  isSelected: boolean;
  isFirstSlide: boolean;
  prefersReducedMotion: boolean | null;
  setLightboxItem: ProcessVariantStageProps["setLightboxItem"];
}

function DiagramCanvasItem({
  topicId,
  variant,
  mode,
  isSelected,
  isFirstSlide,
  prefersReducedMotion,
  setLightboxItem,
}: Readonly<DiagramCanvasItemProps>) {
  const offsetDirection = mode === "optimized" ? 1 : -1;
  const xOffset = prefersReducedMotion ? 0 : 14 * offsetDirection;

  return (
    <m.div
      key={mode}
      aria-hidden={!isSelected}
      inert={!isSelected}
      initial={false}
      animate={isSelected ? { opacity: 1, x: 0 } : { opacity: 0, x: xOffset }}
      transition={isSelected ? SPRING.stage : SPRING.stageExit}
      className={cn(
        "col-start-1 row-start-1 flex size-full items-center justify-center",
        isSelected ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <button
        type="button"
        tabIndex={isSelected ? 0 : -1}
        className="active:scale-0.97 flex size-full min-h-11 cursor-zoom-in items-center justify-center p-3 transition-transform duration-100 ease-out focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none sm:p-5 md:p-6"
        onClick={() => {
          const item = getProcessItem(topicId, mode);
          if (item) {
            setLightboxItem(item);
          }
        }}
        aria-label={`Zoom diagram: ${variant.title}`}
      >
        <img
          src={variant.image}
          alt={variant.title}
          width={800}
          height={500}
          className="notranslate group-hover/canvas:scale-1.015 pointer-events-none size-full rounded-lg object-contain transition-transform duration-300 ease-out select-none"
          translate="no"
          draggable={false}
          loading={isFirstSlide && isSelected ? "eager" : "lazy"}
          fetchPriority={isFirstSlide && isSelected ? "high" : "low"}
          decoding={isFirstSlide && isSelected ? "sync" : "async"}
        />
      </button>
    </m.div>
  );
}

interface FooterDetailsItemProps {
  variant: ProcessVariant;
  mode: "source" | "optimized";
  isSelected: boolean;
  prefersReducedMotion: boolean | null;
  badges?: boolean;
}

interface ScrollableBadgeListProps {
  tags: string[];
}

function ScrollableBadgeList({ tags }: Readonly<ScrollableBadgeListProps>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPointerDownRef = useRef(false);
  const startXRef = useRef(0);
  const scrollLeftStartRef = useRef(0);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || e.button !== 0 || !containerRef.current) {
      return;
    }
    isPointerDownRef.current = true;
    startXRef.current = e.clientX;
    scrollLeftStartRef.current = containerRef.current.scrollLeft;
    containerRef.current.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current || !containerRef.current) return;
    const deltaX = e.clientX - startXRef.current;
    containerRef.current.scrollLeft = scrollLeftStartRef.current - deltaX;
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current || !containerRef.current) return;
    isPointerDownRef.current = false;
    if (containerRef.current.hasPointerCapture(e.pointerId)) {
      containerRef.current.releasePointerCapture(e.pointerId);
    }
  };

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Process tags"
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="no-scrollbar badge-scroll-mask flex w-full cursor-grab touch-pan-x flex-nowrap items-center gap-2 overflow-x-auto overscroll-x-contain px-0.5 select-none focus-visible:ring-1 focus-visible:ring-accent/50 focus-visible:outline-none active:cursor-grabbing"
    >
      {tags.map((tag: string, index: number) => (
        <span
          key={tag}
          title={tag}
          className="inline-flex max-w-70 shrink-0 items-center gap-2 text-sm whitespace-nowrap text-muted/85 transition-colors hover:text-text-primary"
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
  );
}

function FooterDetailsItem({
  variant,
  mode,
  isSelected,
  prefersReducedMotion,
  badges = true,
}: Readonly<FooterDetailsItemProps>) {
  const offsetDirection = mode === "optimized" ? 1 : -1;
  const xOffset = prefersReducedMotion ? 0 : 10 * offsetDirection;

  return (
    <m.div
      key={mode}
      aria-hidden={!isSelected}
      inert={!isSelected}
      initial={false}
      animate={isSelected ? { opacity: 1, x: 0 } : { opacity: 0, x: xOffset }}
      transition={isSelected ? SPRING_STAGE_DELAYED : SPRING.stageExit}
      className={cn(
        "col-start-1 row-start-1 flex flex-col gap-1.5",
        isSelected ? "pointer-events-auto" : "pointer-events-none",
      )}
    >
      <p className="text-sm font-medium text-muted/80">Operational insight</p>
      <p className="line-clamp-2 text-base leading-relaxed text-pretty text-text-primary/90">
        {variant.description}
      </p>
      {badges && variant.specTags && variant.specTags.length > 0 ? (
        <div className="pt-1.5">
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
  isFirstSlide = false,
  badges = true,
}: Readonly<ProcessVariantStageProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const activeVariant = topic[activeViewMode];

  const handleOpenLightbox = () => {
    const item = getProcessItem(topic.id, activeViewMode);
    if (item) {
      setLightboxItem(item);
    }
  };

  return (
    <div className="flex w-full flex-1 flex-col justify-start">
      {/* Permanent Solid Blueprint Stage Canvas (Zero Ghosting & Zero Frame Pop) */}
      <div className="group/canvas relative mb-3 flex aspect-video min-h-0 w-full min-w-0 transform-gpu items-center justify-center overflow-hidden rounded-xl border border-white/10 bg-white transition-colors duration-300 contain-paint select-none hover:border-white/25 sm:mb-5">
        <div className="relative grid size-full grid-cols-1 grid-rows-1">
          {MODES.map((mode) => (
            <DiagramCanvasItem
              key={mode}
              topicId={topic.id}
              variant={topic[mode]}
              mode={mode}
              isSelected={activeViewMode === mode}
              isFirstSlide={isFirstSlide}
              prefersReducedMotion={prefersReducedMotion}
              setLightboxItem={setLightboxItem}
            />
          ))}
        </div>

        {/* Floating LiquidGlass Expand Control */}
        <div className="absolute right-2.5 bottom-2.5 z-10 sm:right-3 sm:bottom-3">
          <LiquidGlassButton
            onClick={handleOpenLightbox}
            tabIndex={-1}
            ariaLabel={`Expand diagram: ${activeVariant.title}`}
            variant="elevated"
            roundedClass="rounded-full sm:rounded-lg"
            magnetic
            magneticStrength={0.04}
            className="size-8 p-0 text-sm font-semibold text-text-primary sm:size-auto sm:px-3 sm:py-1.5"
            innerClassName="flex items-center justify-center sm:gap-1.5"
          >
            <Maximize2 size={14} className="shrink-0 text-accent" />
            <span className="hidden sm:inline">Expand Diagram</span>
          </LiquidGlassButton>
        </div>
      </div>

      {/* Footer Details Stack with 40ms Hierarchical Stagger */}
      <div className="relative grid w-full grid-cols-1 grid-rows-1">
        {MODES.map((mode) => (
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

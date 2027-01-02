import { useDeferredValue } from "react";
import { m, AnimatePresence, type Variants } from "motion/react";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import ProcessCardHeader from "./ProcessCardHeader";
import ProcessVariantStage from "./ProcessVariantStage";
import type { ProcessItem, ProcessViewMode } from "../../data/processItems";
import {
  useProcessStore,
  selectActiveTopic,
  selectActiveViewMode,
} from "../../store/useProcessStore";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { REDUCED_MOTION_TRANSITION } from "../../utils/motionVariants";
import { SPRING } from "../../utils/springConfig";

const TAB_CONTENT_VARIANTS: Variants = {
  hidden: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    scale: prefersReducedMotion ? 1 : 0.99,
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.exit,
  }),
  visible: (prefersReducedMotion: boolean) => ({
    opacity: 1,
    scale: 1,
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.modal,
  }),
  exit: (prefersReducedMotion: boolean) => ({
    opacity: 0,
    scale: prefersReducedMotion ? 1 : 0.99,
    pointerEvents: "none",
    transition: prefersReducedMotion ? REDUCED_MOTION_TRANSITION : SPRING.exit,
  }),
};

interface ProcessDesktopCardProps {
  onOpenLightbox: (item: ProcessItem) => void;
}

const handleViewModeChange = (topicId: number, mode: ProcessViewMode) => {
  useProcessStore.getState().setViewMode(topicId, mode);
};

function ProcessDesktopCard({
  onOpenLightbox,
}: Readonly<ProcessDesktopCardProps>) {
  const activeTopic = useProcessStore(selectActiveTopic);
  const activeViewMode = useProcessStore(selectActiveViewMode);
  const deferredViewMode = useDeferredValue(activeViewMode);
  const prefersReducedMotion = usePrefersReducedMotion();
  return (
    <div className="relative flex w-full min-w-0 flex-col justify-center lg:col-span-7">
      <AnimatePresence
        mode="popLayout"
        initial={false}
        custom={prefersReducedMotion}
      >
        <m.div
          key={activeTopic.id}
          id={`tabpanel-${activeTopic.id}`}
          role="tabpanel"
          aria-labelledby={`tab-${activeTopic.id}`}
          custom={prefersReducedMotion}
          initial="hidden"
          animate="visible"
          exit="exit"
          variants={TAB_CONTENT_VARIANTS}
          className="flex w-full flex-col"
        >
          <StaticGlass
            as="div"
            roundedClass="rounded-2xl"
            className="w-full touch-pan-y flex-col items-stretch justify-start p-8 text-left"
          >
            <ProcessCardHeader
              topicId={activeTopic.id}
              title={activeTopic.title}
              viewMode={activeViewMode}
              onViewModeChange={handleViewModeChange}
            />

            {/* Zero-Unmount Layer Staged Content */}
            <ProcessVariantStage
              topic={activeTopic}
              activeViewMode={deferredViewMode}
              setLightboxItem={onOpenLightbox}
              isPriority
            />
          </StaticGlass>
        </m.div>
      </AnimatePresence>
    </div>
  );
}

export default ProcessDesktopCard;

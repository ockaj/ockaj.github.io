import { AnimatePresence, m, type Variants } from "motion/react";
import { useControls, useTransformContext } from "react-zoom-pan-pinch";
import type { ProcessViewMode } from "../../data/processItems";
import { REDUCED_MOTION_TRANSITION } from "../../utils/motionVariants";
import { SPRING } from "../../utils/springConfig";

interface ZoomableImageProps {
  src: string;
  alt: string;
  mode?: ProcessViewMode;
  prefersReducedMotion?: boolean | null;
}

interface ImageTransitionContext {
  direction: 1 | -1;
  reduced: boolean;
}

const IMAGE_VARIANTS: Variants = {
  enter: ({ direction, reduced }: ImageTransitionContext) => ({
    opacity: 0,
    x: reduced ? 0 : 14 * direction,
  }),
  center: ({ reduced }: ImageTransitionContext) => ({
    opacity: 1,
    x: 0,
    transition: reduced ? REDUCED_MOTION_TRANSITION : SPRING.stage,
  }),
  exit: ({ direction, reduced }: ImageTransitionContext) => ({
    opacity: 0,
    x: reduced ? 0 : -14 * direction,
    transition: reduced ? REDUCED_MOTION_TRANSITION : SPRING.stageExit,
  }),
};

function ZoomableImage({
  src,
  alt,
  mode,
  prefersReducedMotion = false,
}: Readonly<ZoomableImageProps>) {
  const { resetTransform, centerView } = useControls();
  const libraryContext = useTransformContext();

  const toggleZoom = () => {
    const isZoomed = libraryContext.state.scale > 1.01;
    if (isZoomed) {
      resetTransform(200);
    } else {
      centerView(2.5, 200);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      toggleZoom();
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) {
      toggleZoom();
    }
  };

  const transitionContext: ImageTransitionContext = {
    direction: mode === "optimized" ? 1 : -1,
    reduced: Boolean(prefersReducedMotion),
  };

  return (
    <button
      type="button"
      aria-label="Toggle Zoom"
      className="relative m-0 flex size-full cursor-default items-center justify-center border-0 bg-transparent px-4 py-16 group-data-[zoomed=true]:cursor-grab focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none group-data-[zoomed=true]:active:cursor-grabbing md:px-16 md:py-20"
      onClick={handleClick}
      onKeyDown={handleKeyDown}
    >
      <AnimatePresence
        mode="popLayout"
        initial={false}
        custom={transitionContext}
      >
        <m.img
          key={src}
          src={src}
          alt={alt}
          custom={transitionContext}
          variants={IMAGE_VARIANTS}
          initial="enter"
          animate="center"
          exit="exit"
          className="pointer-events-auto max-h-full max-w-full cursor-default touch-none rounded-lg border border-white/5 bg-white object-contain p-3 shadow-2xl outline-1 -outline-offset-1 outline-white/8 select-none group-data-[zoomed=true]:cursor-grab group-data-[zoomed=true]:active:cursor-grabbing md:rounded-xl md:p-8"
          draggable={false}
        />
      </AnimatePresence>
    </button>
  );
}

export default ZoomableImage;

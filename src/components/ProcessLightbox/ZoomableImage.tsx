import { AnimatePresence, m } from "motion/react";
import { useControls, useTransformContext } from "react-zoom-pan-pinch";
import type { ProcessViewMode } from "../../data/processItems";
import {
  createDirectionalFadeVariants,
  type DirectionalFadeContext,
} from "../../utils/motionVariants";
import { SPRING } from "../../utils/springConfig";

interface ZoomableImageProps {
  src: string;
  alt: string;
  mode?: ProcessViewMode;
  prefersReducedMotion?: boolean;
}

const IMAGE_VARIANTS = createDirectionalFadeVariants(14, SPRING.stage);

function ZoomableImage({
  src,
  alt,
  mode,
  prefersReducedMotion = false,
}: Readonly<ZoomableImageProps>) {
  const { resetTransform, centerView } = useControls();
  const libraryContext = useTransformContext();

  const toggleZoom = () => {
    const animationTime = prefersReducedMotion ? 0 : 200;
    const isZoomed = libraryContext.state.scale > 1.01;
    if (isZoomed) {
      void resetTransform(animationTime, "easeOutCubic");
    } else {
      void centerView(2.5, animationTime, "easeOutCubic");
    }
  };

  const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (e.detail === 0) {
      toggleZoom();
    }
  };

  const transitionContext: DirectionalFadeContext = {
    direction: mode === "optimized" ? 1 : -1,
    reduced: prefersReducedMotion,
  };

  return (
    <button
      type="button"
      aria-label="Toggle Zoom"
      className="relative m-0 grid size-full cursor-default place-items-center border-0 bg-transparent px-4 py-16 group-data-[zoomed=true]:cursor-grab focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset group-data-[zoomed=true]:active:cursor-grabbing md:px-16 md:py-20"
      onClick={handleClick}
    >
      <AnimatePresence initial={false} custom={transitionContext}>
        <m.img
          key={src}
          src={src}
          alt={alt}
          custom={transitionContext}
          variants={IMAGE_VARIANTS}
          initial="enter"
          animate="center"
          exit="exit"
          className="pointer-events-auto col-start-1 row-start-1 max-h-full max-w-full cursor-default touch-none rounded-lg border border-white/5 bg-white object-contain p-3 shadow-drawer outline-1 -outline-offset-1 outline-white/8 select-none group-data-[zoomed=true]:cursor-grab group-data-[zoomed=true]:active:cursor-grabbing md:rounded-xl md:p-8"
          draggable={false}
        />
      </AnimatePresence>
    </button>
  );
}

export default ZoomableImage;

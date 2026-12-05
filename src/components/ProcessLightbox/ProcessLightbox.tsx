import { useRef } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { m, AnimatePresence, type Variants } from "motion/react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { useOverlay } from "../../hooks/useAppNavigation";
import {
  useIsMobile,
  usePrefersReducedMotion,
} from "../../hooks/useMediaQuery";
import {
  modalVariants,
  getBackdropTransition,
  REDUCED_MOTION_TRANSITION,
} from "../../utils/motionVariants";
import { SPRING } from "../../utils/springConfig";
import type { ProcessViewMode } from "../../data/processItems";
import ZoomableImage from "./ZoomableImage";
import LightboxControls, { LightboxModeSwitch } from "./LightboxControls";

interface ProcessLightboxProps {
  open?: boolean;
  item: {
    id: number;
    title: string;
    description: string;
    image: string;
    type: string;
    mode?: ProcessViewMode;
  } | null;
  onViewModeChange?: (mode: ProcessViewMode) => void;
  onClose: () => void;
  onExitComplete?: () => void;
}

const DOUBLE_CLICK_CONFIG = {
  mode: "toggle" as const,
  step: 1.5,
  animationTime: 200,
  animationType: "easeOut" as const,
};
const DOUBLE_CLICK_REDUCED_CONFIG = {
  mode: "toggle" as const,
  step: 1.5,
  animationTime: 0,
};
const ZOOM_REDUCED_CONFIG = { disabled: true };
const WHEEL_CONFIG = {
  step: 0.0055,
  wheelDisabled: true,
  touchPadDisabled: false,
};
const PINCH_CONFIG = {
  step: 5,
  disabled: false,
};
const TRACKPAD_PANNING_CONFIG = { disabled: false };
const PANNING_CONFIG = { velocityDisabled: true };
const ZOOM_ANIMATION_CONFIG = {
  disabled: false,
  size: 0.4,
  animationTime: 200,
  animationType: "easeOut" as const,
};
const TRANSFORM_CONTAINER_STYLE: React.CSSProperties = {
  width: "100%",
  height: "100%",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
};
const DIALOG_POPUP_STYLE: React.CSSProperties = {
  transformOrigin: "center center",
};

const SPRING_STAGE_DELAYED = { ...SPRING.stage, delay: 0.04 };

interface FooterTransitionContext {
  direction: 1 | -1;
  reduced: boolean;
}

const FOOTER_DESCRIPTION_VARIANTS: Variants = {
  enter: ({ direction, reduced }: FooterTransitionContext) => ({
    opacity: 0,
    x: reduced ? 0 : 10 * direction,
  }),
  center: ({ reduced }: FooterTransitionContext) => ({
    opacity: 1,
    x: 0,
    transition: reduced ? REDUCED_MOTION_TRANSITION : SPRING_STAGE_DELAYED,
  }),
  exit: ({ direction, reduced }: FooterTransitionContext) => ({
    opacity: 0,
    x: reduced ? 0 : -10 * direction,
    transition: reduced ? REDUCED_MOTION_TRANSITION : SPRING.stageExit,
  }),
};

interface LightboxFooterProps {
  title: string;
  description: string;
  isMobile: boolean;
  prefersReducedMotion: boolean | null;
  viewMode?: ProcessViewMode;
  onViewModeChange?: (mode: ProcessViewMode) => void;
}

function LightboxFooter({
  title,
  description,
  isMobile,
  prefersReducedMotion,
  viewMode,
  onViewModeChange,
}: Readonly<LightboxFooterProps>) {
  const transitionContext: FooterTransitionContext = {
    direction: viewMode === "optimized" ? 1 : -1,
    reduced: Boolean(prefersReducedMotion),
  };

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-black/95 via-black/40 to-transparent p-5 pb-safe-5">
      {isMobile && viewMode && onViewModeChange ? (
        <div className="notranslate mb-4 flex justify-center" translate="no">
          <LightboxModeSwitch
            viewMode={viewMode}
            onViewModeChange={onViewModeChange}
          />
        </div>
      ) : null}
      <Dialog.Title
        id="lightbox-title"
        className="mb-1 text-base font-semibold text-balance text-white"
      >
        {title}
      </Dialog.Title>
      <div className="relative overflow-hidden">
        <AnimatePresence
          mode="popLayout"
          initial={false}
          custom={transitionContext}
        >
          <m.div
            key={`${viewMode ?? "default"}-${description}`}
            custom={transitionContext}
            variants={FOOTER_DESCRIPTION_VARIANTS}
            initial="enter"
            animate="center"
            exit="exit"
          >
            <Dialog.Description className="text-sm text-pretty text-white/80">
              {description}
            </Dialog.Description>
          </m.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function ProcessLightbox({
  open = true,
  item,
  onViewModeChange,
  onClose,
  onExitComplete,
}: Readonly<ProcessLightboxProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const popupRef = useRef<HTMLDivElement>(null);

  // Close lightbox on back swipe / browser back button
  useOverlay(open, onClose, item ? `lightbox-${item.id}` : "lightbox");

  const isMobile = useIsMobile();
  const containerRef = useRef<HTMLDivElement>(null);

  if (typeof document === "undefined" || !item) return null;

  return (
    <Dialog.Root
      open={open}
      modal
      disablePointerDismissal
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <AnimatePresence onExitComplete={onExitComplete}>
        {open ? (
          <Dialog.Portal keepMounted>
            {/* Backdrop */}
            <Dialog.Backdrop
              onClick={onClose}
              render={
                <m.div
                  initial={{ opacity: 0 }}
                  animate={{
                    opacity: 1,
                    transition: getBackdropTransition(prefersReducedMotion),
                  }}
                  exit={{
                    opacity: 0,
                    transition: getBackdropTransition(prefersReducedMotion),
                  }}
                  className="fixed inset-0 z-90 overscroll-contain bg-black/70 backdrop-blur-none md:backdrop-blur-sm"
                />
              }
            />

            {/* Modal Viewport Container */}
            <Dialog.Viewport className="pointer-events-none fixed inset-0 z-100 flex touch-none items-center justify-center p-0 md:p-6">
              <Dialog.Popup
                ref={popupRef}
                initialFocus={popupRef}
                render={
                  <m.div
                    className="pointer-events-auto relative z-10 flex h-dvh max-h-dvh w-full max-w-7xl flex-col overflow-hidden rounded-none border-0 border-white/10 bg-surface shadow-2xl focus:outline-none md:aspect-16/10 md:h-auto md:max-h-85vh md:rounded-3xl md:border"
                    custom={{ prefersReducedMotion, isMobile }}
                    variants={modalVariants}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                    style={DIALOG_POPUP_STYLE}
                  />
                }
              >
                {/* Specular sheen header overlay matching CV modal */}
                <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-28 bg-linear-to-b from-white/5 to-transparent" />
                {/* Full Viewport for Diagram (Responsive flex) */}
                <div
                  ref={containerRef}
                  data-zoomed="false"
                  className="group relative flex w-full flex-1 cursor-default touch-none items-center justify-center overflow-hidden bg-surface p-0 data-[zoomed=true]:cursor-grab data-[zoomed=true]:active:cursor-grabbing md:h-full"
                >
                  <TransformWrapper
                    initialScale={1}
                    minScale={1}
                    maxScale={10}
                    centerOnInit
                    limitToBounds
                    smooth={!prefersReducedMotion}
                    doubleClick={
                      prefersReducedMotion
                        ? DOUBLE_CLICK_REDUCED_CONFIG
                        : DOUBLE_CLICK_CONFIG
                    }
                    wheel={WHEEL_CONFIG}
                    pinch={PINCH_CONFIG}
                    panning={PANNING_CONFIG}
                    trackPadPanning={TRACKPAD_PANNING_CONFIG}
                    zoomAnimation={
                      prefersReducedMotion
                        ? ZOOM_REDUCED_CONFIG
                        : ZOOM_ANIMATION_CONFIG
                    }
                    onTransform={(_ref, state) => {
                      const zoomed = state.scale > 1.01;
                      if (
                        containerRef.current &&
                        (containerRef.current.dataset.zoomed === "true") !==
                          zoomed
                      ) {
                        containerRef.current.dataset.zoomed = String(zoomed);
                      }
                    }}
                  >
                    {/* Floating Island Control Panel inside context to use useControls */}
                    <LightboxControls
                      isMobile={isMobile}
                      viewMode={item.mode}
                      onViewModeChange={onViewModeChange}
                    />

                    <TransformComponent
                      wrapperClass="w-full h-full flex justify-center items-center cursor-default group-data-[zoomed=true]:cursor-grab group-data-[zoomed=true]:active:cursor-grabbing"
                      contentClass="w-full h-full flex justify-center items-center cursor-default group-data-[zoomed=true]:cursor-grab group-data-[zoomed=true]:active:cursor-grabbing"
                      wrapperStyle={TRANSFORM_CONTAINER_STYLE}
                      contentStyle={TRANSFORM_CONTAINER_STYLE}
                    >
                      <ZoomableImage
                        src={item.image}
                        alt={item.title}
                        mode={item.mode}
                        prefersReducedMotion={prefersReducedMotion}
                      />
                    </TransformComponent>
                  </TransformWrapper>
                </div>

                {/* Bottom text info overlay */}
                <LightboxFooter
                  title={item.title}
                  description={item.description}
                  isMobile={isMobile}
                  prefersReducedMotion={prefersReducedMotion}
                  viewMode={item.mode}
                  onViewModeChange={onViewModeChange}
                />
              </Dialog.Popup>
            </Dialog.Viewport>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

export default ProcessLightbox;

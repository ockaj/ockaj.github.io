import { useRef, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { m, AnimatePresence } from "motion/react";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { useOverlay } from "../../hooks/useAppNavigation";
import {
  useIsMobile,
  usePrefersReducedMotion,
} from "../../hooks/useMediaQuery";
import { BaseModal } from "../BaseModal";
import { ChevronDown } from "../Icons";
import {
  createDirectionalFadeVariants,
  type DirectionalFadeContext,
} from "../../utils/motionVariants";
import { SPRING } from "../../utils/springConfig";
import type { ProcessItem, ProcessViewMode } from "../../data/processItems";
import ZoomableImage from "./ZoomableImage";
import LightboxControls, { LightboxModeSwitch } from "./LightboxControls";
import LightboxInfoSheet from "./LightboxInfoSheet";

interface ProcessLightboxProps {
  open?: boolean;
  item: ProcessItem;
  onViewModeChange?: (mode: ProcessViewMode) => void;
  onClose: () => void;
  onExitComplete?: () => void;
}

const DOUBLE_CLICK_CONFIG = {
  mode: "toggle" as const,
  step: 1.5,
  animationTime: 200,
  animationType: "easeOutCubic" as const,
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
const TRACKPAD_PANNING_CONFIG = { disabled: false, velocityDisabled: false };
const TRACKPAD_PANNING_REDUCED_CONFIG = {
  disabled: false,
  velocityDisabled: true,
};
const PANNING_CONFIG = { velocityDisabled: false };
const PANNING_REDUCED_CONFIG = { velocityDisabled: true };
const ZOOM_ANIMATION_CONFIG = {
  disabled: false,
  size: 0.4,
  animationTime: 200,
  animationType: "easeOutCubic" as const,
};
const AUTO_ALIGNMENT_CONFIG = {
  animationType: "easeOutCubic" as const,
  animationTime: 220,
  velocityAlignmentTime: 350,
};
const AUTO_ALIGNMENT_REDUCED_CONFIG = {
  animationTime: 0,
  velocityAlignmentTime: 0,
};
const VELOCITY_ANIMATION_CONFIG = {
  animationType: "easeOutCubic" as const,
  animationTime: 300,
  maxAnimationTime: 700,
  inertia: 1,
};
const VELOCITY_ANIMATION_REDUCED_CONFIG = { disabled: true };
const TRANSFORM_CONTAINER_STYLE: React.CSSProperties = {
  width: "100%",
  height: "100%",
  display: "flex",
  justifyContent: "center",
  alignItems: "center",
};
const FOOTER_DESCRIPTION_VARIANTS = createDirectionalFadeVariants(
  10,
  SPRING.stageDelayed,
);

interface LightboxMobileSwipeHintProps {
  hidden: boolean;
  infoOpen: boolean;
  onOpenInfo: () => void;
}

function LightboxMobileSwipeHint({
  hidden,
  infoOpen,
  onOpenInfo,
}: Readonly<LightboxMobileSwipeHintProps>) {
  return (
    <button
      type="button"
      onClick={onOpenInfo}
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : 0}
      aria-expanded={infoOpen}
      aria-controls="lightbox-info-sheet"
      className={
        hidden
          ? "pointer-events-none inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-text-primary/80 opacity-0 transition-opacity duration-150 text-shadow-scrim"
          : "pointer-events-auto inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1 text-xs font-medium text-text-primary/80 opacity-100 transition-opacity duration-150 text-shadow-scrim hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none"
      }
    >
      <ChevronDown size={12} className="rotate-180" />
      <span>Swipe up for details</span>
    </button>
  );
}

interface LightboxFooterProps {
  itemId: number;
  title: string;
  description: string;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  viewMode?: ProcessViewMode;
  onViewModeChange?: (mode: ProcessViewMode) => void;
  infoOpen?: boolean;
  isZoomed?: boolean;
  onOpenInfo?: () => void;
}

function LightboxFooter({
  itemId,
  title,
  description,
  isMobile,
  prefersReducedMotion,
  viewMode,
  onViewModeChange,
  infoOpen = false,
  isZoomed = false,
  onOpenInfo,
}: Readonly<LightboxFooterProps>) {
  const transitionContext: DirectionalFadeContext = {
    direction: viewMode === "optimized" ? 1 : -1,
    reduced: prefersReducedMotion,
  };

  const desktopOpacityClass = isZoomed ? "opacity-0" : "opacity-100";

  return (
    <div
      className={
        isMobile
          ? "pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-bg/85 via-bg/35 to-transparent px-5 pt-8 pb-safe-6"
          : `pointer-events-none absolute inset-x-0 bottom-0 z-20 bg-linear-to-t from-bg/95 via-bg/70 to-transparent px-5 pt-10 pb-safe-5 transition-opacity duration-200 ${desktopOpacityClass}`
      }
    >
      {isMobile && viewMode && onViewModeChange ? (
        <div
          className="notranslate flex flex-col items-center gap-2"
          translate="no"
        >
          {onOpenInfo ? (
            <LightboxMobileSwipeHint
              hidden={infoOpen || isZoomed}
              infoOpen={infoOpen}
              onOpenInfo={onOpenInfo}
            />
          ) : null}
          <LightboxModeSwitch
            viewMode={viewMode}
            onViewModeChange={onViewModeChange}
          />
        </div>
      ) : null}
      {isMobile ? (
        <Dialog.Title id="lightbox-title" className="sr-only">
          {title}
        </Dialog.Title>
      ) : null}
      <Dialog.Description
        className={
          isMobile
            ? "sr-only"
            : "relative overflow-hidden text-sm text-pretty text-text-primary/90 text-shadow-scrim"
        }
      >
        <AnimatePresence
          mode="popLayout"
          initial={false}
          custom={transitionContext}
        >
          {isMobile ? (
            <span key="mobile-sr">{description}</span>
          ) : (
            <m.span
              key={itemId}
              custom={transitionContext}
              variants={FOOTER_DESCRIPTION_VARIANTS}
              initial="enter"
              animate="center"
              exit="exit"
              className="block"
            >
              {description}
            </m.span>
          )}
        </AnimatePresence>
      </Dialog.Description>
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

  // Close lightbox on back swipe / browser back button
  useOverlay(open, onClose, `lightbox-${item.id}`);

  const isMobile = useIsMobile();
  const [infoOpen, setInfoOpen] = useState(false);
  const [isZoomed, setIsZoomed] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const effectiveInfoOpen = open && isMobile && infoOpen;

  const handleClose = () => {
    setInfoOpen(false);
    setIsZoomed(false);
    onClose();
  };

  return (
    <BaseModal
      open={open}
      onClose={handleClose}
      onExitComplete={onExitComplete}
      portalKey="lightbox-portal"
      viewportClassName="pointer-events-none fixed inset-y-0 left-0 z-100 flex w-dvw touch-none items-center justify-center p-0 md:p-6"
      popupClassName="pointer-events-auto relative z-10 flex h-dvh max-h-dvh w-full max-w-7xl flex-col overflow-hidden rounded-none border-0 border-white/10 bg-surface shadow-modal focus:outline-none md:aspect-16/10 md:h-auto md:max-h-85vh md:rounded-3xl md:border"
    >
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
          panning={
            prefersReducedMotion ? PANNING_REDUCED_CONFIG : PANNING_CONFIG
          }
          trackPadPanning={
            prefersReducedMotion
              ? TRACKPAD_PANNING_REDUCED_CONFIG
              : TRACKPAD_PANNING_CONFIG
          }
          autoAlignment={
            prefersReducedMotion
              ? AUTO_ALIGNMENT_REDUCED_CONFIG
              : AUTO_ALIGNMENT_CONFIG
          }
          velocityAnimation={
            prefersReducedMotion
              ? VELOCITY_ANIMATION_REDUCED_CONFIG
              : VELOCITY_ANIMATION_CONFIG
          }
          zoomAnimation={
            prefersReducedMotion ? ZOOM_REDUCED_CONFIG : ZOOM_ANIMATION_CONFIG
          }
          onTransform={(_ref, state) => {
            const zoomed = state.scale > 1.01;
            if (
              containerRef.current &&
              (containerRef.current.dataset.zoomed === "true") !== zoomed
            ) {
              containerRef.current.dataset.zoomed = String(zoomed);
              setIsZoomed(zoomed);
            }
          }}
        >
          {/* Floating Island Control Panel inside context to use useControls */}
          <LightboxControls
            title={item.title}
            isMobile={isMobile}
            prefersReducedMotion={prefersReducedMotion}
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

      {/* Bottom text info overlay (desktop) / mode switch + swipe hint (mobile) */}
      <LightboxFooter
        itemId={item.id}
        title={item.title}
        description={item.description}
        isMobile={isMobile}
        prefersReducedMotion={prefersReducedMotion}
        viewMode={item.mode}
        onViewModeChange={onViewModeChange}
        infoOpen={effectiveInfoOpen}
        isZoomed={isZoomed}
        onOpenInfo={() => setInfoOpen(true)}
      />

      {/* Native Base UI vertical bottom sheet with swipe-up area and detents */}
      {isMobile ? (
        <LightboxInfoSheet
          open={effectiveInfoOpen}
          swipeDisabled={isZoomed}
          title={item.title}
          description={item.description}
          mode={item.mode}
          specTags={item.specTags}
          onOpenChange={setInfoOpen}
        />
      ) : null}
    </BaseModal>
  );
}

export default ProcessLightbox;

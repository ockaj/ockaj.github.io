import {
  createContext,
  use,
  useState,
  useRef,
  useEffect,
  type ReactNode,
} from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  m,
  AnimatePresence,
  frame,
  useDragControls,
  useMotionValue,
  useTransform,
  type MotionValue,
  Variants,
  DragControls,
  PanInfo,
} from "motion/react";
import { X } from "./Icons";
import DialogBackdrop from "./DialogBackdrop";
import { LiquidGlassButton } from "./LiquidGlass/Button";
import { SPRING } from "../utils/springConfig";
import { REDUCED_MOTION_TRANSITION } from "../utils/motionVariants";
import {
  useIsMobile,
  useIsTouchDevice,
  usePrefersReducedMotion,
} from "../hooks/useMediaQuery";
import { useOverlay } from "../hooks/useAppNavigation";
import { isVirtualClick } from "../utils/virtualClick";
import { cn } from "cn";

interface BaseDrawerProps {
  open?: boolean;
  title: string;
  icon?: ReactNode;
  onClose: () => void;
  children: ReactNode;
  maxWidthClass?: string;
  hashId?: string;
  onExitComplete?: () => void;
}

interface DrawerCustom {
  prefersReducedMotion: boolean;
  exitVelocityX?: number;
}

interface DrawerContextValue {
  canDrag: boolean;
  dragControls: DragControls;
}

const DrawerContext = createContext<DrawerContextValue | null>(null);

function useDrawerContext(): DrawerContextValue {
  const context = use(DrawerContext);
  if (!context) {
    throw new Error("Drawer subcomponents must reside within BaseDrawer.");
  }
  return context;
}

const DRAWER_SHEEN_OVERLAY = (
  <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-28 bg-linear-to-b from-white/5 to-transparent" />
);

function getVisibleTransition(custom: DrawerCustom) {
  if (custom.prefersReducedMotion) return REDUCED_MOTION_TRANSITION;
  return SPRING.drawer;
}

function getHiddenTransition(custom: DrawerCustom) {
  if (custom.prefersReducedMotion) return REDUCED_MOTION_TRANSITION;
  if (custom.exitVelocityX !== undefined && custom.exitVelocityX > 0) {
    return {
      ...SPRING.exit,
      velocity: custom.exitVelocityX,
    };
  }
  return SPRING.exit;
}

const drawerVariants: Variants = {
  hidden: (custom: DrawerCustom) => ({
    x: custom.prefersReducedMotion ? 0 : "100%",
    opacity: 0,
    pointerEvents: "none",
    transition: getHiddenTransition(custom),
  }),
  visible: (custom: DrawerCustom) => ({
    x: 0,
    opacity: 1,
    pointerEvents: "auto",
    transition: getVisibleTransition(custom),
  }),
};

const DRAG_CONSTRAINTS = { left: 0, right: 0 } as const;
const DRAG_ELASTIC = { left: 0.05, right: 1 } as const;
const SWIPE_HYSTERESIS_PX = 10;
const SWIPE_HYSTERESIS_SQ = SWIPE_HYSTERESIS_PX * SWIPE_HYSTERESIS_PX;
const HORIZONTAL_LOCK_RATIO = 1.25;

function canScrollHorizontallyLeft(
  target: HTMLElement | null,
  boundary: HTMLElement,
): boolean {
  let node = target;
  while (node && node !== boundary) {
    if (node.scrollLeft > 0 && node.scrollWidth > node.clientWidth) {
      return true;
    }
    node = node.parentElement;
  }
  return false;
}

function useSyntheticClickSuppression() {
  const cleanupRef = useRef<() => void>(() => {});

  useEffect(() => {
    return () => {
      cleanupRef.current();
    };
  }, []);

  const suppressSyntheticClick = () => {
    cleanupRef.current();

    if (typeof document === "undefined") return;

    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    function cleanup() {
      if (timeoutId !== undefined) {
        clearTimeout(timeoutId);
        timeoutId = undefined;
      }
      cleanupRef.current = () => {};
      document.removeEventListener("pointerdown", restore, true);
      document.removeEventListener("click", restore, true);
    }

    function restore(event: MouseEvent | PointerEvent) {
      if (event.type === "click") {
        const mouseEvent = event as MouseEvent;
        if (mouseEvent.detail !== 0 && !isVirtualClick(mouseEvent)) {
          event.preventDefault();
          event.stopPropagation();
          event.stopImmediatePropagation?.();
        }
        cleanup();
        return;
      }

      if (event.type === "pointerdown") {
        cleanup();
      }
    }

    cleanupRef.current = cleanup;
    timeoutId = setTimeout(cleanup, 500);

    document.addEventListener("pointerdown", restore, true);
    document.addEventListener("click", restore, true);
  };

  return suppressSyntheticClick;
}

interface DrawerHeaderProps {
  readonly title: string;
  readonly icon?: ReactNode;
  readonly scrollTopMV: MotionValue<number>;
  readonly progressMV: MotionValue<number>;
  readonly prefersReducedMotion: boolean;
}

function DrawerHeader({
  title,
  icon,
  scrollTopMV,
  progressMV,
  prefersReducedMotion,
}: DrawerHeaderProps) {
  const { canDrag, dragControls } = useDrawerContext();
  const edgeOpacity = useTransform(scrollTopMV, [0, 32], [0, 1]);
  const titleOpacity = useTransform(scrollTopMV, [56, 116], [0, 1]);
  const titleY = useTransform(
    scrollTopMV,
    [56, 116],
    prefersReducedMotion ? [0, 0] : [6, 0],
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canDrag) return;
    if ((e.target as HTMLElement).closest("button, a, [role='button']")) {
      return;
    }
    if (e.cancelable && e.pointerType !== "touch") {
      e.preventDefault();
    }
    dragControls.start(e);
  };

  return (
    <div
      data-drawer-header=""
      className={cn(
        "absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-6 pt-safe-6 pb-4 md:px-8 md:pt-5",
        canDrag && "cursor-grab touch-none select-none active:cursor-grabbing",
      )}
      onPointerDown={handlePointerDown}
    >
      <m.div
        aria-hidden="true"
        className="drawer-scroll-edge pointer-events-none absolute inset-0"
        style={{ opacity: edgeOpacity }}
      />

      <m.div
        className="relative z-10 min-w-0 flex-1"
        style={{ opacity: titleOpacity, y: titleY }}
      >
        <Dialog.Title className="flex min-w-0 items-center gap-2 text-sm font-semibold text-text-primary">
          {icon ? (
            <span className="flex shrink-0 items-center">{icon}</span>
          ) : null}
          <span className="truncate">{title}</span>
        </Dialog.Title>
      </m.div>

      <div className="relative z-10 shrink-0">
        <Dialog.Close
          render={
            <LiquidGlassButton
              variant="elevated"
              ariaLabel="Close panel"
              className="size-11 p-0"
            >
              <X size={16} />
            </LiquidGlassButton>
          }
        />
      </div>

      <m.div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-px bg-white/6"
        style={{ opacity: edgeOpacity }}
      >
        <m.div
          className="h-full origin-left bg-accent/80"
          style={{ scaleX: progressMV }}
        />
      </m.div>
    </div>
  );
}

function useDrawerDrag(open: boolean, onClose: () => void) {
  const isMobile = useIsMobile();
  const isTouchDevice = useIsTouchDevice();
  const canDrag = isMobile || isTouchDevice;
  const dragControls = useDragControls();
  const suppressSyntheticClick = useSyntheticClickSuppression();
  const [exitVelocityX, setExitVelocityX] = useState<number | undefined>(
    undefined,
  );

  const resetExitVelocity = () => {
    setExitVelocityX(undefined);
  };

  const handleDragEnd = (
    _e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    const projectedX =
      info.offset.x + (info.velocity.x / 1000) * (0.998 / (1 - 0.998));
    const isDeliberateSwipe = info.offset.x > 60;
    const reachedThreshold = projectedX > 200 || info.velocity.x > 750;
    if (isDeliberateSwipe && reachedThreshold) {
      suppressSyntheticClick();
      setExitVelocityX(info.velocity.x);
      onClose();
    }
  };

  const swipeCleanupRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!open) {
      swipeCleanupRef.current?.();
    }
    return () => {
      swipeCleanupRef.current?.();
    };
  }, [open]);

  const handleContentPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!canDrag || !e.isPrimary) return;
    if (e.pointerType !== "touch" && e.pointerType !== "pen") return;

    const target = e.target as HTMLElement | null;
    if (target?.closest("button, a, [role='button'], [data-drawer-header]")) {
      return;
    }

    if (canScrollHorizontallyLeft(target, e.currentTarget)) {
      return;
    }

    swipeCleanupRef.current?.();

    const startX = e.clientX;
    const startY = e.clientY;
    const pointerId = e.pointerId;

    const cleanup = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", cleanup);
      window.removeEventListener("pointercancel", cleanup);
      swipeCleanupRef.current = null;
    };

    const onPointerMove = (moveEvent: PointerEvent) => {
      if (moveEvent.pointerId !== pointerId) return;

      const dx = moveEvent.clientX - startX;
      const dy = moveEvent.clientY - startY;
      if (dx * dx + dy * dy < SWIPE_HYSTERESIS_SQ) return;

      cleanup();

      // Commit only when rightward horizontal intent clearly dominates vertical scroll
      if (dx > 0 && dx > Math.abs(dy) * HORIZONTAL_LOCK_RATIO) {
        dragControls.start(moveEvent);
      }
    };

    swipeCleanupRef.current = cleanup;
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", cleanup, { passive: true });
    window.addEventListener("pointercancel", cleanup, { passive: true });
  };

  return {
    canDrag,
    dragControls,
    exitVelocityX,
    resetExitVelocity,
    handleDragEnd,
    handleContentPointerDown,
  };
}

function BaseDrawer({
  open = true,
  title,
  icon,
  onClose,
  children,
  maxWidthClass = "max-w-2xl",
  hashId = "drawer",
  onExitComplete,
}: Readonly<BaseDrawerProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const {
    canDrag,
    dragControls,
    exitVelocityX,
    resetExitVelocity,
    handleDragEnd,
    handleContentPointerDown,
  } = useDrawerDrag(open, onClose);
  const popupRef = useRef<HTMLDivElement>(null);
  const scrollTopMV = useMotionValue(0);
  const progressMV = useMotionValue(0);
  const dragWillChange = useMotionValue<"auto" | "transform">("auto");
  const pendingScrollTargetRef = useRef<HTMLElement | null>(null);
  const scrollFrameScheduledRef = useRef(false);

  useEffect(() => {
    scrollTopMV.set(0);
    progressMV.set(0);
    dragWillChange.set("auto");
    pendingScrollTargetRef.current = null;
    scrollFrameScheduledRef.current = false;
  }, [open, title, scrollTopMV, progressMV, dragWillChange]);

  const handleScrollCapture = (e: React.UIEvent<HTMLDivElement>) => {
    pendingScrollTargetRef.current = e.target as HTMLElement;
    if (scrollFrameScheduledRef.current) return;
    scrollFrameScheduledRef.current = true;
    frame.read(() => {
      scrollFrameScheduledRef.current = false;
      const target = pendingScrollTargetRef.current;
      pendingScrollTargetRef.current = null;
      if (!target) return;
      const maxScroll = target.scrollHeight - target.clientHeight;
      if (maxScroll <= 0) return;
      scrollTopMV.set(target.scrollTop);
      progressMV.set(Math.min(1, Math.max(0, target.scrollTop / maxScroll)));
    });
  };

  useOverlay(open, onClose, hashId);

  const drawerContextValue: DrawerContextValue = {
    canDrag,
    dragControls,
  };

  const drawerCustom: DrawerCustom = {
    prefersReducedMotion: !!prefersReducedMotion,
    exitVelocityX,
  };

  const handleDragStart = () => {
    dragWillChange.set("transform");
  };

  const handleDrawerDragEnd = (
    e: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo,
  ) => {
    dragWillChange.set("auto");
    handleDragEnd(e, info);
  };

  const handleExitComplete = () => {
    dragWillChange.set("auto");
    resetExitVelocity();
    onExitComplete?.();
  };

  if (typeof document === "undefined") return null;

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
      <AnimatePresence
        custom={drawerCustom}
        onExitComplete={handleExitComplete}
      >
        {open ? (
          <Dialog.Portal key="drawer-portal" keepMounted>
            <DrawerContext value={drawerContextValue}>
              <DialogBackdrop onClick={onClose} />

              <Dialog.Popup
                ref={popupRef}
                initialFocus={popupRef}
                render={
                  <m.div
                    custom={drawerCustom}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                    variants={drawerVariants}
                    drag={canDrag ? "x" : false}
                    dragControls={dragControls}
                    dragListener={false}
                    dragDirectionLock
                    dragConstraints={DRAG_CONSTRAINTS}
                    dragElastic={DRAG_ELASTIC}
                    onDragStart={canDrag ? handleDragStart : undefined}
                    onDragEnd={canDrag ? handleDrawerDragEnd : undefined}
                    style={
                      canDrag
                        ? { touchAction: "pan-y", willChange: dragWillChange }
                        : undefined
                    }
                    className={cn(
                      "fixed top-0 right-0 z-100 flex h-dvh w-full flex-col overflow-hidden overscroll-contain border-l border-white/10 bg-surface shadow-drawer focus:outline-none md:bg-surface/95",
                      maxWidthClass,
                    )}
                  />
                }
              >
                <div
                  className="relative flex size-full min-h-0 flex-col"
                  onPointerDown={handleContentPointerDown}
                  onScrollCapture={handleScrollCapture}
                >
                  {DRAWER_SHEEN_OVERLAY}

                  <DrawerHeader
                    title={title}
                    icon={icon}
                    scrollTopMV={scrollTopMV}
                    progressMV={progressMV}
                    prefersReducedMotion={!!prefersReducedMotion}
                  />

                  {children}
                </div>
              </Dialog.Popup>
            </DrawerContext>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

export default BaseDrawer;

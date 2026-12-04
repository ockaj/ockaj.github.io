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
  useDragControls,
  Variants,
  DragControls,
  PanInfo,
} from "motion/react";
import { X } from "./Icons";
import { LiquidGlassButton } from "./LiquidGlass/Button";
import { SPRING } from "../utils/springConfig";
import {
  getBackdropTransition,
  REDUCED_MOTION_TRANSITION,
} from "../utils/motionVariants";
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
  onClose: () => void;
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
    transition: getHiddenTransition(custom),
  }),
  visible: (custom: DrawerCustom) => ({
    x: 0,
    opacity: 1,
    transition: getVisibleTransition(custom),
  }),
};

const DRAG_CONSTRAINTS = { left: 0, right: 0 } as const;
const DRAG_ELASTIC = { left: 0.05, right: 1 } as const;
const DRAG_TOUCH_STYLE = { touchAction: "pan-y" } as const;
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

function DrawerBackdrop() {
  const { onClose } = useDrawerContext();
  const prefersReducedMotion = usePrefersReducedMotion();
  const transition = getBackdropTransition(prefersReducedMotion);

  return (
    <Dialog.Backdrop
      onClick={onClose}
      render={
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, transition }}
          exit={{ opacity: 0, transition }}
          className="fixed inset-0 z-90 overscroll-contain bg-black/70 backdrop-blur-none md:backdrop-blur-sm"
        />
      }
    />
  );
}

interface DrawerHeaderProps {
  readonly title: string;
  readonly icon?: ReactNode;
}

function DrawerHeader({ title, icon }: DrawerHeaderProps) {
  const { canDrag, dragControls } = useDrawerContext();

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
        "relative z-30 flex shrink-0 items-center justify-between border-b border-white/10 px-6 pt-safe-6 pb-6 md:pt-6",
        canDrag && "cursor-grab touch-none select-none active:cursor-grabbing",
      )}
      onPointerDown={handlePointerDown}
    >
      <Dialog.Title className="flex items-center gap-2 text-sm font-semibold text-text-primary/90">
        {icon ? <span className="flex items-center">{icon}</span> : null}
        <span>{title}</span>
      </Dialog.Title>
      <Dialog.Close
        render={
          <LiquidGlassButton ariaLabel="Close panel" className="size-11 p-0">
            <X size={16} />
          </LiquidGlassButton>
        }
      />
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
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open && exitVelocityX !== undefined) {
      setExitVelocityX(undefined);
    }
  }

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
    handleDragEnd,
    handleContentPointerDown,
  } = useDrawerDrag(open, onClose);

  useOverlay(open, onClose, hashId);

  const drawerContextValue: DrawerContextValue = {
    canDrag,
    dragControls,
    onClose,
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
      <AnimatePresence onExitComplete={onExitComplete}>
        {open ? (
          <Dialog.Portal keepMounted>
            <DrawerContext value={drawerContextValue}>
              <DrawerBackdrop />

              <Dialog.Popup
                render={
                  <m.div
                    custom={{
                      prefersReducedMotion: !!prefersReducedMotion,
                      exitVelocityX,
                    }}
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
                    onDragEnd={handleDragEnd}
                    style={canDrag ? DRAG_TOUCH_STYLE : undefined}
                    className={cn(
                      "fixed top-0 right-0 z-100 flex h-dvh w-full flex-col overflow-hidden overscroll-contain border-l border-white/10 bg-surface shadow-drawer md:bg-surface/90 md:backdrop-blur-2xl",
                      maxWidthClass,
                      canDrag && "will-change-transform",
                    )}
                  />
                }
              >
                <div
                  className="relative flex size-full min-h-0 flex-col"
                  onPointerDown={handleContentPointerDown}
                >
                  {DRAWER_SHEEN_OVERLAY}

                  <DrawerHeader title={title} icon={icon} />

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

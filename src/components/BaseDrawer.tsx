import { useEffect, useRef, type ReactNode } from "react";
import { Drawer } from "@base-ui/react/drawer";
import {
  frame,
  m,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "motion/react";
import { X } from "./Icons";
import { LiquidGlassButton } from "./LiquidGlass/Button";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { useOverlay } from "../hooks/useAppNavigation";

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

const DRAWER_SHEEN_OVERLAY = (
  <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-28 bg-linear-to-b from-white/5 to-transparent" />
);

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
  const edgeOpacity = useTransform(scrollTopMV, [0, 32], [0, 1]);
  const titleOpacity = useTransform(scrollTopMV, [56, 116], [0, 1]);
  const titleY = useTransform(
    scrollTopMV,
    [56, 116],
    prefersReducedMotion ? [0, 0] : [6, 0],
  );

  return (
    <div
      data-drawer-header=""
      className="absolute inset-x-0 top-0 z-30 flex items-center justify-between gap-4 px-6 pt-safe-6 pb-4 md:px-8 md:pt-5"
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
        <Drawer.Title className="flex min-w-0 items-center gap-2 text-sm font-semibold text-text-primary">
          {icon ? (
            <span className="flex shrink-0 items-center">{icon}</span>
          ) : null}
          <span className="truncate">{title}</span>
        </Drawer.Title>
      </m.div>

      <div className="relative z-10 shrink-0">
        <Drawer.Close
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
  const popupRef = useRef<HTMLDivElement>(null);
  const scrollTopMV = useMotionValue(0);
  const progressMV = useMotionValue(0);
  const pendingScrollTargetRef = useRef<HTMLElement | null>(null);
  const scrollFrameScheduledRef = useRef(false);

  useEffect(() => {
    scrollTopMV.set(0);
    progressMV.set(0);
    pendingScrollTargetRef.current = null;
    scrollFrameScheduledRef.current = false;
  }, [open, title, scrollTopMV, progressMV]);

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

  if (typeof document === "undefined") return null;

  return (
    <Drawer.Root
      open={open}
      modal
      swipeDirection="right"
      disablePointerDismissal
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
      onOpenChangeComplete={(nextOpen) => {
        if (!nextOpen) {
          onExitComplete?.();
        }
      }}
    >
      <Drawer.Portal keepMounted>
        <Drawer.Backdrop
          onClick={onClose}
          className="drawer-backdrop fixed inset-y-0 left-0 z-90 w-dvw overscroll-contain bg-black/70 backdrop-blur-none md:backdrop-blur-sm"
        />

        <Drawer.Viewport className="pointer-events-none fixed inset-y-0 left-0 z-100 w-dvw">
          <Drawer.Popup
            ref={popupRef}
            initialFocus={popupRef}
            className={`drawer-popup pointer-events-auto fixed top-0 right-0 flex h-dvh w-full flex-col overflow-hidden overscroll-contain border-l border-white/10 bg-surface shadow-drawer focus:outline-none md:bg-surface/95 ${maxWidthClass}`}
          >
            <Drawer.Content
              className="relative flex size-full min-h-0 flex-col"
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
            </Drawer.Content>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export default BaseDrawer;

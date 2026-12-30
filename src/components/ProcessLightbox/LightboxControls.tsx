import { useRef, useSyncExternalStore } from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  useControls,
  useTransformContext,
  useTransformEffect,
} from "react-zoom-pan-pinch";
import { Plus, Minus, X } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { InteractiveGlass } from "../LiquidGlass/Glass";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import { Tabs, Tab } from "../LiquidGlass/Tabs";
import { handleToolbarKeyDown } from "../../utils/toolbarKeyboard";
import {
  PROCESS_VIEW_MODES,
  type ProcessViewMode,
} from "../../data/processItems";

interface LightboxModeSwitchProps {
  viewMode: ProcessViewMode;
  onViewModeChange: (mode: ProcessViewMode) => void;
}

export function LightboxModeSwitch({
  viewMode,
  onViewModeChange,
}: Readonly<LightboxModeSwitchProps>) {
  return (
    <StaticGlass
      tint="hsl(var(--bg))"
      roundedClass="rounded-full"
      className="pointer-events-auto p-1"
    >
      <Tabs
        value={viewMode}
        onChange={onViewModeChange}
        layoutId="lightbox-view-mode-pill"
        variant="capsule"
        aria-label="Diagram view mode"
        className="grid grid-cols-2 items-center select-none"
      >
        {PROCESS_VIEW_MODES.map(({ value, label }) => (
          <Tab
            key={value}
            value={value}
            className="relative flex toolbar-item-h cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
            activeClassName="font-semibold text-text-primary"
          >
            <span>{label}</span>
          </Tab>
        ))}
      </Tabs>
    </StaticGlass>
  );
}

interface LightboxControlsProps {
  title?: string;
  isMobile: boolean;
  prefersReducedMotion: boolean;
  viewMode?: ProcessViewMode;
  onViewModeChange?: (mode: ProcessViewMode) => void;
}

function LightboxControls({
  title,
  isMobile,
  prefersReducedMotion,
  viewMode,
  onViewModeChange,
}: Readonly<LightboxControlsProps>) {
  const libraryContext = useTransformContext();
  const scaleTextRef = useRef<HTMLSpanElement>(null);
  const { zoomIn, zoomOut, resetTransform } = useControls();
  const isHoveredRef = useRef(false);
  const currentScaleRef = useRef(1);
  const animationTime = prefersReducedMotion ? 0 : 200;

  const canZoomIn = useSyncExternalStore(
    libraryContext.onChange,
    () => libraryContext.state.scale < 9.99,
    () => true,
  );

  const canZoomOut = useSyncExternalStore(
    libraryContext.onChange,
    () => libraryContext.state.scale > 1.01,
    () => false,
  );

  const updateText = () => {
    const el = scaleTextRef.current;
    if (!el) return;

    const scaleVal = currentScaleRef.current;
    const isZoomed = scaleVal > 1.01;
    const nextText =
      isZoomed && (isMobile || isHoveredRef.current)
        ? "Reset"
        : `${Math.round(scaleVal * 100)}%`;

    if (el.textContent !== nextText) {
      el.textContent = nextText;
    }
  };

  useTransformEffect(({ state }) => {
    currentScaleRef.current = state.scale;
    updateText();
  });

  return (
    <div
      className="notranslate pointer-events-none absolute inset-x-4 top-safe-4 z-60 flex items-center justify-center md:top-4 md:justify-between"
      translate="no"
    >
      {!isMobile && viewMode && onViewModeChange ? (
        <LightboxModeSwitch
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
        />
      ) : (
        <div className="hidden md:block" />
      )}

      {!isMobile && title ? (
        <Dialog.Title
          id="lightbox-title"
          className="pointer-events-none absolute left-1/2 hidden max-w-xs -translate-x-1/2 truncate text-center text-sm font-semibold tracking-tight text-text-primary/95 md:block lg:max-w-md"
        >
          {title}
        </Dialog.Title>
      ) : null}

      <div
        role="toolbar"
        aria-label="Diagram controls"
        onKeyDown={handleToolbarKeyDown}
        className="pointer-events-auto flex items-center gap-2"
      >
        {/* Scale / Reset (Solo glass capsule) */}
        <span
          className="notranslate inline-flex"
          translate="no"
          onMouseEnter={() => {
            isHoveredRef.current = true;
            updateText();
          }}
          onMouseLeave={() => {
            isHoveredRef.current = false;
            updateText();
          }}
        >
          <LiquidGlassButton
            variant="elevated"
            tint="hsl(var(--bg))"
            data-toolbar-item=""
            disabled={!canZoomOut}
            ariaLabel={canZoomOut ? "Reset zoom" : undefined}
            title={canZoomOut ? "Reset zoom" : undefined}
            roundedClass="rounded-full"
            className="notranslate flex toolbar-h w-16 items-center justify-center text-sm font-medium text-text-primary transition-opacity select-none disabled:pointer-events-none disabled:cursor-default disabled:opacity-40"
            onClick={() => {
              if (currentScaleRef.current > 1.01) {
                void resetTransform(animationTime, "easeOutCubic");
              }
            }}
          >
            <span
              ref={scaleTextRef}
              className="notranslate tabular-nums"
              translate="no"
            >
              100%
            </span>
          </LiquidGlassButton>
        </span>

        {/* Zoom In / Out (Shared glass group capsule) */}
        <InteractiveGlass
          as="div"
          role="group"
          aria-label="Zoom controls"
          tint="hsl(var(--bg))"
          roundedClass="rounded-full"
          springScale
          className="p-1"
          innerClassName="flex items-center gap-1"
        >
          <LiquidGlassButton
            variant="toolbar"
            onClick={() => {
              void zoomOut(0.15, animationTime, "easeOutCubic");
            }}
            disabled={!canZoomOut}
            roundedClass="rounded-full"
            className="flex toolbar-item-size items-center justify-center p-0 text-text-primary"
            ariaLabel="Zoom Out"
            title="Zoom Out"
          >
            <Minus size={16} />
          </LiquidGlassButton>

          <LiquidGlassButton
            variant="toolbar"
            onClick={() => {
              void zoomIn(0.15, animationTime, "easeOutCubic");
            }}
            disabled={!canZoomIn}
            roundedClass="rounded-full"
            className="flex toolbar-item-size items-center justify-center p-0 text-text-primary"
            ariaLabel="Zoom In"
            title="Zoom In"
          >
            <Plus size={16} />
          </LiquidGlassButton>
        </InteractiveGlass>

        {/* Close (Solo circular glass capsule) */}
        <Dialog.Close
          render={
            <LiquidGlassButton
              variant="elevated"
              tint="hsl(var(--bg))"
              data-toolbar-item=""
              ariaLabel="Close lightbox"
              title="Close"
              className="toolbar-solo-size p-0"
            >
              <X size={16} />
            </LiquidGlassButton>
          }
        />
      </div>
    </div>
  );
}

export default LightboxControls;

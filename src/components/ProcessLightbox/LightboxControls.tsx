import { useSyncExternalStore } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { useControls, useTransformContext } from "react-zoom-pan-pinch";
import { Plus, Minus, X } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { InteractiveGlass } from "../LiquidGlass/Glass";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import { DraggableTabs, DraggableTab } from "../LiquidGlass/DraggableTabs";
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
      <DraggableTabs
        value={viewMode}
        onChange={onViewModeChange}
        layoutId="lightbox-view-mode-pill"
        variant="capsule"
        aria-label="Diagram view mode"
        className="grid grid-cols-2 items-center select-none"
      >
        {PROCESS_VIEW_MODES.map(({ value, label }) => (
          <DraggableTab
            key={value}
            value={value}
            className="relative flex toolbar-item-h cursor-pointer items-center justify-center rounded-full px-4 text-sm font-semibold text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
            activeClassName="text-text-primary"
          >
            <span>{label}</span>
          </DraggableTab>
        ))}
      </DraggableTabs>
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
  const { zoomIn, zoomOut, resetTransform } = useControls();
  const animationTime = prefersReducedMotion ? 0 : 200;

  const scalePercent = useSyncExternalStore(
    libraryContext.onChange,
    () => Math.round(libraryContext.state.scale * 100),
    () => 100,
  );
  const canZoomIn = scalePercent < 999;
  const canZoomOut = scalePercent > 101;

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
          className={`pointer-events-none absolute left-1/2 hidden max-w-xs -translate-x-1/2 truncate text-center text-sm font-semibold tracking-tight text-text-primary/95 transition-opacity duration-200 text-shadow-scrim md:block lg:max-w-md ${canZoomOut ? "opacity-0" : "opacity-100"}`}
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
        {/* Zoom Out / Percentage Reset / Zoom In (Shared glass group capsule) */}
        <InteractiveGlass
          as="div"
          role="group"
          aria-label="Zoom controls"
          tint="hsl(var(--bg))"
          roundedClass="rounded-full"
          springScale
          className="p-1"
          innerClassName="flex items-center gap-0.5"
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
              if (canZoomOut) {
                void resetTransform(animationTime, "easeOutCubic");
              }
            }}
            disabled={!canZoomOut}
            roundedClass="rounded-full"
            className="notranslate flex toolbar-item-h w-14 items-center justify-center p-0 text-sm font-medium text-text-primary tabular-nums disabled:text-text-primary/70 disabled:opacity-100"
            ariaLabel={
              canZoomOut
                ? `Reset zoom (currently ${scalePercent}%)`
                : `Zoom level ${scalePercent}%`
            }
            title={canZoomOut ? "Reset zoom (100%)" : undefined}
          >
            <span className="notranslate" translate="no">
              {scalePercent}%
            </span>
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

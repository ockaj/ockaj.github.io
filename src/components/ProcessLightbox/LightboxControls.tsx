import { useRef, useSyncExternalStore } from "react";
import { Dialog } from "@base-ui/react/dialog";
import {
  useControls,
  useTransformContext,
  useTransformEffect,
} from "react-zoom-pan-pinch";
import { Plus, Minus, X } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import { Tabs, Tab } from "../LiquidGlass/Tabs";
import type { ProcessViewMode } from "../../data/processItems";

interface LightboxModeSwitchProps {
  viewMode: ProcessViewMode;
  onViewModeChange: (mode: ProcessViewMode) => void;
}

export function LightboxModeSwitch({
  viewMode,
  onViewModeChange,
}: Readonly<LightboxModeSwitchProps>) {
  const handleModeChange = (val: string | number) => {
    onViewModeChange(val as ProcessViewMode);
  };

  return (
    <StaticGlass
      tint="hsl(var(--bg))"
      roundedClass="rounded-full"
      className="pointer-events-auto p-1.5"
    >
      <Tabs
        value={viewMode}
        onChange={handleModeChange}
        layoutId="lightbox-view-mode-pill"
        variant="capsule"
        aria-label="Diagram view mode"
        className="isolate inline-flex transform-gpu items-center gap-0.5 rounded-full select-none"
      >
        <Tab
          value="source"
          className="relative flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium text-text-primary/75 transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none md:h-11"
          activeClassName="font-semibold text-text-primary"
        >
          <span>Source</span>
        </Tab>
        <Tab
          value="optimized"
          className="relative flex h-9 cursor-pointer items-center justify-center rounded-full px-4 text-sm font-medium text-text-primary/75 transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none md:h-11"
          activeClassName="font-semibold text-text-primary"
        >
          <span>Optimized</span>
        </Tab>
      </Tabs>
    </StaticGlass>
  );
}

interface LightboxControlsProps {
  isMobile: boolean;
  viewMode?: ProcessViewMode;
  onViewModeChange?: (mode: ProcessViewMode) => void;
}

function LightboxControls({
  isMobile,
  viewMode,
  onViewModeChange,
}: Readonly<LightboxControlsProps>) {
  const libraryContext = useTransformContext();
  const scaleTextRef = useRef<HTMLSpanElement>(null);
  const { zoomIn, zoomOut, resetTransform } = useControls();
  const isHoveredRef = useRef(false);
  const currentScaleRef = useRef(1);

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
    const scaleVal = currentScaleRef.current;
    const isZoomed = scaleVal > 1.01;

    if (scaleTextRef.current) {
      if (isZoomed && (isMobile || isHoveredRef.current)) {
        scaleTextRef.current.innerText = "Reset";
      } else {
        scaleTextRef.current.innerText = `${Math.round(scaleVal * 100)}%`;
      }
    }
  };

  useTransformEffect(({ state }) => {
    currentScaleRef.current = state.scale;
    updateText();
  });

  const showDesktopModeSwitch = Boolean(!isMobile && viewMode && onViewModeChange);

  return (
    <div
      className="notranslate pointer-events-none absolute inset-x-4 top-safe-4 z-60 flex items-center justify-center md:top-4 md:justify-between"
      translate="no"
    >
      {showDesktopModeSwitch && viewMode && onViewModeChange ? (
        <LightboxModeSwitch
          viewMode={viewMode}
          onViewModeChange={onViewModeChange}
        />
      ) : (
        <div className="hidden md:block" />
      )}

      <StaticGlass
        tint="hsl(var(--bg))"
        roundedClass="rounded-full"
        className="pointer-events-auto p-1.5"
        innerClassName="flex items-center gap-1.5"
      >
        {/* Scale / Reset */}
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
            disabled={!canZoomOut}
            roundedClass="rounded-full"
            springScale={canZoomOut}
            className="notranslate flex h-11 w-16 items-center justify-center text-sm font-medium text-text-primary transition-opacity select-none disabled:pointer-events-none disabled:cursor-default disabled:opacity-40"
            onClick={() => {
              if (currentScaleRef.current > 1.01) {
                resetTransform(200);
              }
            }}
            magnetic={canZoomOut}
            magneticStrength={0.04}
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

        {/* Zoom In */}
        <LiquidGlassButton
          onClick={() => zoomIn(0.15, 200)}
          disabled={!canZoomIn}
          magnetic={canZoomIn}
          magneticStrength={0.04}
          roundedClass="rounded-full"
          className="flex size-11 items-center justify-center p-0 text-text-primary transition-opacity disabled:pointer-events-none disabled:opacity-40"
          ariaLabel="Zoom In"
        >
          <Plus size={16} />
        </LiquidGlassButton>

        {/* Zoom Out */}
        <LiquidGlassButton
          onClick={() => zoomOut(0.15, 200)}
          disabled={!canZoomOut}
          magnetic={canZoomOut}
          magneticStrength={0.04}
          roundedClass="rounded-full"
          className="flex size-11 items-center justify-center p-0 text-text-primary transition-opacity disabled:pointer-events-none disabled:opacity-40"
          ariaLabel="Zoom Out"
        >
          <Minus size={16} />
        </LiquidGlassButton>

        {/* Separator */}
        <div className="mx-0.5 h-4 w-px bg-white/8" />

        {/* Close */}
        <Dialog.Close
          render={
            <LiquidGlassButton
              ariaLabel="Close lightbox"
              magnetic
              magneticStrength={0.04}
              roundedClass="rounded-full"
              className="flex size-11 items-center justify-center p-0 text-text-primary"
            >
              <X size={16} />
            </LiquidGlassButton>
          }
        />
      </StaticGlass>
    </div>
  );
}

export default LightboxControls;

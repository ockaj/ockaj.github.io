import {
  createContext,
  use,
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
  type ReactNode,
  type RefObject,
} from "react";
import type { MotionValue } from "motion/react";
import { useResizeObserver } from "../../hooks/useResizeObserver";
import { useRipple } from "./internal/useRipple";
import DraggableTabHighlight from "./internal/DraggableTabHighlight";
import { useDraggableTabs } from "./internal/useDraggableTabs";
import type { TabsPhysicsController } from "./internal/liquidGlassStore";
import type { TabValue } from "./internal/tabScaleMath";
import { TabsProvider, type TabsShellProps } from "./internal/TabsShell";
import { useTabsShellController } from "./internal/useTabsShell";
import { getDefaultTabRadius } from "./internal/liquidGlassUtils";
import { StaticTabButton } from "./internal/StaticTabButton";
import { DraggableTabButton } from "./internal/DraggableTabButton";
import type {
  DraggableTabBridge,
  TabButtonBaseProps,
} from "./internal/tabButtonShared";
import { DEFAULT_STYLE, type TabOrientation } from "./internal/types";

type DraggableTabsProps<T extends string | number = string | number> =
  TabsShellProps<T>;

type DraggableTabProps = TabButtonBaseProps;

interface DraggableTabsContextValue {
  isDraggable: boolean;
  bridge: DraggableTabBridge;
}

const NOOP_BRIDGE: DraggableTabBridge = {
  registerTabElement: () => {},
  measureTabs: () => {},
  handleTabPointerDown: () => false,
  consumeDragClickSuppression: () => false,
  isGrabActive: () => false,
};

const DraggableTabsContext = createContext<DraggableTabsContextValue | null>(
  null,
);

interface DraggableTabsControllerProps {
  controller: TabsPhysicsController;
  containerRef: RefObject<HTMLDivElement | null>;
  registerBridge: (bridge: DraggableTabBridge | null) => void;
  scaleX: MotionValue<number>;
  scaleY: MotionValue<number>;
  orientation: TabOrientation;
  isMobileNav: boolean;
  isTouchDevice: boolean;
  prefersReducedMotion: boolean;
  onChange?: (value: TabValue) => void;
  effectiveRoundedClass: string;
  highlightClassName: string;
  highlightStyle: CSSProperties;
}

function DraggableTabsController({
  controller,
  containerRef,
  registerBridge,
  scaleX,
  scaleY,
  orientation,
  isMobileNav,
  isTouchDevice,
  prefersReducedMotion,
  onChange,
  effectiveRoundedClass,
  highlightClassName,
  highlightStyle,
}: Readonly<DraggableTabsControllerProps>) {
  const draggableRipple = useRipple(!prefersReducedMotion);

  const draggable = useDraggableTabs({
    controller,
    containerRef,
    scaleX,
    scaleY,
    rippleScale: draggableRipple.rippleScale,
    rippleOpacity: draggableRipple.rippleOpacity,
    isMobileNav,
    isTouchDevice,
    prefersReducedMotion,
    effectiveRoundedClass,
    onChange,
    triggerRippleAt: draggableRipple.triggerAt,
    releaseRipple: draggableRipple.release,
  });

  useResizeObserver(containerRef, draggable.measureTabs);

  useLayoutEffect(() => {
    registerBridge({
      registerTabElement: draggable.registerTabElement,
      measureTabs: draggable.measureTabs,
      handleTabPointerDown: draggable.handleTabPointerDown,
      consumeDragClickSuppression: draggable.consumeDragClickSuppression,
      isGrabActive: draggable.isGrabActive,
    });
    return () => {
      registerBridge(null);
    };
  }, [
    registerBridge,
    draggable.registerTabElement,
    draggable.measureTabs,
    draggable.handleTabPointerDown,
    draggable.consumeDragClickSuppression,
    draggable.isGrabActive,
  ]);

  return (
    <DraggableTabHighlight
      store={controller.store}
      orientation={orientation}
      isMobileNav={isMobileNav}
      isTouchDevice={isTouchDevice}
      pillX={draggable.pillX}
      pillY={draggable.pillY}
      totalScaleX={draggable.totalScaleX}
      totalScaleY={draggable.totalScaleY}
      mobileActiveBorderRadius={draggable.mobileActiveBorderRadius}
      pillOpacity={draggable.pillOpacity}
      scaleX={scaleX}
      scaleY={scaleY}
      hasUnequalTabs={draggable.hasUnequalTabs}
      baseWidthMv={draggable.baseWidthMv}
      baseHeightMv={draggable.baseHeightMv}
      getTabDimensionsForValue={draggable.getTabDimensionsForValue}
      effectiveRoundedClass={effectiveRoundedClass}
      contextHighlightClass={highlightClassName}
      contextHighlightStyle={highlightStyle}
      prefersReducedMotion={prefersReducedMotion}
      rippleX={draggableRipple.rippleX}
      rippleY={draggableRipple.rippleY}
      rippleScale={draggableRipple.rippleScale}
      rippleOpacity={draggableRipple.rippleOpacity}
      rippleWillChange={draggableRipple.rippleWillChange}
      rippleScaleX={draggable.rippleScaleX}
      rippleScaleY={draggable.rippleScaleY}
    />
  );
}

function DraggableTabs<T extends TabValue>({
  value,
  onChange,
  layoutId,
  orientation = "horizontal",
  children,
  variant = "capsule",
  roundedClass,
  className = "",
  highlightClassName = "navbar-highlight-flat",
  highlightStyle = DEFAULT_STYLE,
  style,
  listRole = "tablist",
  disableAnimation = false,
  ...rest
}: Readonly<DraggableTabsProps<T>>): ReactNode {
  const shell = useTabsShellController({
    value,
    layoutId,
    orientation,
    disableAnimation,
  });

  const isDraggable = orientation === "horizontal";
  const bridgeRef = useRef<DraggableTabBridge | null>(null);

  const registerBridge = (bridge: DraggableTabBridge | null) => {
    bridgeRef.current = bridge;
  };

  const canLeaveTabs = () =>
    !(isDraggable && bridgeRef.current?.isGrabActive());

  const shouldSuppressClickCapture = () =>
    Boolean(isDraggable && bridgeRef.current?.consumeDragClickSuppression());

  const draggableContextValue = useMemo<DraggableTabsContextValue>(
    () => ({
      isDraggable,
      bridge: isDraggable
        ? {
            registerTabElement: (val, el) => {
              bridgeRef.current?.registerTabElement(val, el);
            },
            measureTabs: () => {
              bridgeRef.current?.measureTabs();
            },
            handleTabPointerDown: (val, e) =>
              bridgeRef.current?.handleTabPointerDown(val, e) ?? false,
            consumeDragClickSuppression: () =>
              bridgeRef.current?.consumeDragClickSuppression() ?? false,
            isGrabActive: () => bridgeRef.current?.isGrabActive() ?? false,
          }
        : NOOP_BRIDGE,
    }),
    [isDraggable],
  );

  const effectiveRoundedClass = roundedClass ?? getDefaultTabRadius(variant);

  return (
    <DraggableTabsContext value={draggableContextValue}>
      <TabsProvider
        shell={shell}
        onChange={onChange as ((val: TabValue) => void) | undefined}
        layoutId={layoutId}
        orientation={orientation}
        variant={variant}
        roundedClass={effectiveRoundedClass}
        className={className}
        highlightClassName={highlightClassName}
        highlightStyle={highlightStyle}
        style={style}
        role={listRole}
        isRelative={isDraggable}
        enableSharedRipple={!isDraggable && !shell.prefersReducedMotion}
        canLeaveTabs={canLeaveTabs}
        shouldSuppressClickCapture={shouldSuppressClickCapture}
        htmlProps={rest}
      >
        {isDraggable ? (
          <DraggableTabsController
            controller={shell.controller}
            containerRef={shell.containerRef}
            registerBridge={registerBridge}
            scaleX={shell.scaleX}
            scaleY={shell.scaleY}
            orientation={orientation}
            isMobileNav={shell.isMobileNav}
            isTouchDevice={shell.isTouchDevice}
            prefersReducedMotion={shell.prefersReducedMotion}
            onChange={onChange as ((val: TabValue) => void) | undefined}
            effectiveRoundedClass={effectiveRoundedClass}
            highlightClassName={highlightClassName}
            highlightStyle={highlightStyle}
          />
        ) : null}
        {children}
      </TabsProvider>
    </DraggableTabsContext>
  );
}

DraggableTabs.displayName = "DraggableTabs";

function DraggableTab(props: Readonly<DraggableTabProps>) {
  const draggableCtx = use(DraggableTabsContext);
  if (!draggableCtx) {
    throw new Error(
      "DraggableTab must be used within a DraggableTabs component",
    );
  }
  if (draggableCtx.isDraggable) {
    return <DraggableTabButton {...props} dragBridge={draggableCtx.bridge} />;
  }
  return <StaticTabButton {...props} />;
}

DraggableTab.displayName = "DraggableTab";

export { DraggableTabs, DraggableTab };

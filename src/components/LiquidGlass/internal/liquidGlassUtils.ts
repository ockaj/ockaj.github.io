import {
  type CSSProperties,
  type DragEvent,
  type KeyboardEvent,
  type MouseEvent,
  type MouseEventHandler,
  type ReactNode,
  type ElementType,
} from "react";
import { clamp, m, type MotionStyle } from "motion/react";
import { mergeProps } from "@base-ui/react/merge-props";
import { cn } from "cn";
import { SPRING } from "../../../utils/springConfig";
import { INNER_GLASS_STYLE } from "./config";
import {
  DEFAULT_STYLE,
  type InternalGlassVariant,
  type LiquidGlassTagProps,
  type LiquidGlassAnimationProps,
  type LiquidGlassDomProps,
  type TabVariant,
} from "./types";

export const HIGHLIGHT_TARGET_RADIUS =
  "calc(var(--base-radius) + max(0px, min(var(--pill-w, 120px) * (var(--expand-x, var(--scale-x)) - 1), var(--pill-h, 36px) * (var(--expand-y, var(--scale-y)) - 1)) / 2))";

export const HIGHLIGHT_RADIUS =
  "calc(var(--target-radius) / var(--scale-x)) / calc(var(--target-radius) / var(--scale-y))";

export const TAP_PRESS_TRANSITION = {
  scaleX: SPRING.glassTouchPress,
  scaleY: SPRING.glassTouchPress,
} as const;

export const TAP_RELEASE_TRANSITION = {
  scaleX: SPRING.glassTouchRelease,
  scaleY: SPRING.glassTouchRelease,
} as const;

export function createKeyboardClickHandler(
  onClick?: (e: MouseEvent<HTMLElement>) => void,
) {
  return (e: KeyboardEvent<HTMLElement>) => {
    if ((e.key === "Enter" || e.key === " ") && onClick) {
      e.preventDefault();
      const syntheticMouseEvent = Object.create(e);
      syntheticMouseEvent.type = "click";
      syntheticMouseEvent.button = 0;
      syntheticMouseEvent.buttons = 1;
      onClick(syntheticMouseEvent as MouseEvent<HTMLElement>);
    }
  };
}

export const SEMANTIC_CONTAINERS = new Set(["article"]);

export const TAG_MAP: { readonly [tag: string]: ElementType | undefined } = {
  a: m.a,
  button: m.button,
  div: m.div,
  span: m.span,
  article: m.article,
};

type GlassTagElement = (props: LiquidGlassTagProps) => ReactNode;

function preventDefaultOnDragStart(e: DragEvent<HTMLElement>): void {
  (e as { preventDefault?: () => void }).preventDefault?.();
}

type GlassTagType = "div" | "button" | "a" | "article" | "span";

interface GlassSurfaceOptions {
  as?: GlassTagType;
  href?: string;
  download?: string;
  target?: string;
  rel?: string;
  ariaLabel?: string;
  onClick?: unknown;
  onKeyDown?: (e: KeyboardEvent<HTMLElement>) => void;
  className?: string;
  innerClassName?: string;
  roundedClass?: string;
  variant?: InternalGlassVariant;
  tint?: string;
  isHovered?: boolean;
  tagStyle?: CSSProperties | MotionStyle;
  animationProps?: LiquidGlassAnimationProps;
  domProps?: LiquidGlassDomProps;
}

export interface GlassVariantPresentation {
  surfaceClasses: string;
  tintStyle: CSSProperties | undefined;
  dataVariant: InternalGlassVariant | undefined;
  dataTint: "" | undefined;
}

export function resolveGlassVariantPresentation(
  variant: InternalGlassVariant | undefined,
  tint: string | undefined,
): GlassVariantPresentation {
  const hasTint = Boolean(tint && tint.trim().length > 0);
  const tintStyle = hasTint
    ? ({ "--glass-tint": tint } as CSSProperties)
    : undefined;
  const dataTint = hasTint ? "" : undefined;

  switch (variant) {
    case "filled":
      return {
        surfaceClasses: "liquid-glass-btn-filled text-bg",
        tintStyle,
        dataVariant: "filled",
        dataTint,
      };
    case "tinted":
      return {
        surfaceClasses:
          "liquid-glass-btn-tinted backdrop-blur-sm md:backdrop-blur-lg backdrop-saturate-150 text-text-primary",
        tintStyle,
        dataVariant: "tinted",
        dataTint,
      };
    case "glass":
      return {
        surfaceClasses: cn(
          "bg-surface/35 backdrop-blur-sm md:backdrop-blur-lg backdrop-saturate-150 text-text-primary",
          hasTint && "liquid-glass-btn-glass",
        ),
        tintStyle,
        dataVariant: undefined,
        dataTint,
      };
    case "regular":
      return {
        surfaceClasses: cn(
          "liquid-glass-regular text-text-primary",
          hasTint && "liquid-glass-surface-tinted",
        ),
        tintStyle,
        dataVariant: "regular",
        dataTint,
      };
    case "clear":
      return {
        surfaceClasses: cn(
          "liquid-glass-clear text-text-primary",
          hasTint && "liquid-glass-surface-tinted",
        ),
        tintStyle,
        dataVariant: "clear",
        dataTint,
      };
    case "elevated":
      return {
        surfaceClasses: cn(
          "liquid-glass-elevated text-text-primary",
          hasTint && "liquid-glass-surface-tinted",
        ),
        tintStyle,
        dataVariant: "elevated",
        dataTint,
      };
    default:
      return {
        surfaceClasses: hasTint
          ? "liquid-glass-surface-tinted backdrop-blur-sm md:backdrop-blur-lg backdrop-saturate-150 text-text-primary"
          : "bg-surface/35 backdrop-blur-sm md:backdrop-blur-lg backdrop-saturate-150 text-text-primary",
        tintStyle,
        dataVariant: undefined,
        dataTint,
      };
  }
}

interface ResolvedGlassSurface {
  isInline: boolean;
  tagProps: LiquidGlassTagProps;
  contentClasses: string;
  borderActiveClasses: string;
  innerGlassStyle: CSSProperties;
}

function resolveBorderActiveClass(isHovered: boolean): string {
  return isHovered ? "bg-white/[0.03]" : "bg-white/[0.015]";
}

function applyInteractiveElementProps(
  tagProps: LiquidGlassTagProps,
  as: GlassTagType,
  href: string | undefined,
  download: string | undefined,
  target: string | undefined,
  rel: string | undefined,
  onClick: unknown,
  onKeyDown: ((e: KeyboardEvent<HTMLElement>) => void) | undefined,
  domProps: LiquidGlassDomProps | undefined,
  isDisabled: boolean,
): void {
  if (href) {
    tagProps.href = href;
    tagProps.download = download;
    tagProps.target = target;
    tagProps.rel = rel;
    tagProps.onClick = isDisabled
      ? undefined
      : (onClick as MouseEventHandler<HTMLAnchorElement>);
    return;
  }

  if (as === "button") {
    tagProps.type = domProps?.type ?? "button";
    tagProps.onClick = isDisabled
      ? undefined
      : (onClick as MouseEventHandler<HTMLButtonElement>);
    return;
  }

  if (isDisabled || !onClick) {
    if (isDisabled) {
      tagProps.onClick = undefined;
    }
    return;
  }

  tagProps.onClick = onClick as MouseEventHandler<HTMLElement>;
  if (as !== "a" && !SEMANTIC_CONTAINERS.has(as)) {
    tagProps.role = domProps?.role ?? "button";
    tagProps.tabIndex = domProps?.tabIndex ?? 0;
    tagProps.onKeyDown = onKeyDown;
  }
}

export function resolveGlassSurfaceProps({
  as = "div",
  href,
  download,
  target,
  rel,
  ariaLabel,
  onClick,
  onKeyDown,
  className = "",
  innerClassName = "",
  roundedClass = "rounded-full",
  variant,
  tint,
  isHovered = false,
  tagStyle = DEFAULT_STYLE,
  animationProps,
  domProps,
}: GlassSurfaceOptions): ResolvedGlassSurface {
  const borderActiveClasses = resolveBorderActiveClass(isHovered);
  const { surfaceClasses, tintStyle, dataVariant, dataTint } =
    resolveGlassVariantPresentation(variant, tint);
  const isDisabled = Boolean(
    domProps?.disabled ||
    domProps?.["aria-disabled"] === true ||
    domProps?.["aria-disabled"] === "true",
  );
  const isInteractive =
    !isDisabled && Boolean(as === "button" || href || onClick);
  const cursorAndFocusClasses = isInteractive
    ? "cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black"
    : "cursor-default";

  const baseClasses = cn(
    "group relative isolate inline-flex items-center justify-center overflow-hidden shadow-glass select-none [-webkit-user-drag:none] [user-drag:none]",
    surfaceClasses,
    cursorAndFocusClasses,
    roundedClass,
    className,
  );

  const resolvedAs: GlassTagType = href ? "a" : as;
  const isInline =
    resolvedAs === "a" || resolvedAs === "button" || resolvedAs === "span";
  const contentClasses = cn(
    "relative z-30 size-full",
    isInline && "flex items-center justify-center gap-2 font-semibold",
    innerClassName,
  );

  const resolvedStyle = tintStyle ? { ...tintStyle, ...tagStyle } : tagStyle;

  const baseSurfaceProps: LiquidGlassTagProps = {
    className: baseClasses,
    style: resolvedStyle,
    "aria-label": ariaLabel,
    "data-glass-variant": dataVariant,
    "data-glass-tint": dataTint,
    draggable: false,
  };

  const tagProps = mergeProps<GlassTagElement>(
    baseSurfaceProps,
    animationProps as LiquidGlassTagProps | undefined,
    domProps as LiquidGlassTagProps | undefined,
    { onDragStart: preventDefaultOnDragStart },
  ) as LiquidGlassTagProps;

  applyInteractiveElementProps(
    tagProps,
    as,
    href,
    download,
    target,
    rel,
    onClick,
    onKeyDown,
    domProps,
    isDisabled,
  );

  return {
    isInline,
    tagProps,
    contentClasses,
    borderActiveClasses,
    innerGlassStyle: INNER_GLASS_STYLE,
  };
}

export function getEntryDimensions(entry: ResizeObserverEntry): {
  width: number;
  height: number;
} {
  let width = 0;
  let height = 0;

  if (entry.borderBoxSize) {
    const borderBox = Array.isArray(entry.borderBoxSize)
      ? entry.borderBoxSize[0]
      : entry.borderBoxSize;
    if (borderBox && borderBox.inlineSize > 0 && borderBox.blockSize > 0) {
      width = borderBox.inlineSize;
      height = borderBox.blockSize;
    }
  }

  if (width === 0 || height === 0) {
    width = entry.contentRect?.width ?? 0;
    height = entry.contentRect?.height ?? 0;
  }

  return { width, height };
}

export function computeGlassBaseScale(
  width: number,
  height: number,
  grow: number,
): number {
  const safeHeight =
    Number.isFinite(height) && height > 0 ? Math.max(height, 20) : 20;
  const safeWidth = Number.isFinite(width) && width > 0 ? width : safeHeight;
  const safeGrow = Number.isFinite(grow) ? grow : 0;
  return 1 + safeGrow / Math.max(safeWidth, safeHeight);
}

export function computeReactiveSheenBoxShadow(
  x: number,
  y: number,
  holding: number,
  width: number,
  height: number,
): string {
  const h = clamp(0, 1, holding);
  const halfW = Math.max(width / 2, 1);
  const halfH = Math.max(height / 2, 1);

  // Stock hover (h=0): full edge travel [-1, 1] and 1.2px multiplier.
  // Hold / drag (h=1): contracted clamp [-0.65, 0.65] and 0.75px multiplier to avoid rim mask blowout.
  const maxNorm = 1 - 0.35 * h;
  const normX = clamp(-maxNorm, maxNorm, x / halfW);
  const normY = clamp(-maxNorm, maxNorm, y / halfH);
  const mult = 1.2 - 0.45 * h;
  const ix = (-normX * mult).toFixed(2);
  const iy = (-normY * mult).toFixed(2);

  return `inset ${ix}px ${iy}px 2px oklch(100% 0 0 / 0.18), inset ${ix}px ${iy}px 6px oklch(100% 0 0 / 0.08)`;
}

const NAVBAR_HIGHLIGHT_REGEX = /navbar-highlight-(?:active|flat)/g;

export function resolveContextHighlightClass(
  contextHighlightClass: string | undefined,
  isNavbarActive: boolean,
): string {
  if (!contextHighlightClass) return "";
  if (contextHighlightClass.includes("navbar-highlight-")) {
    return contextHighlightClass.replace(
      NAVBAR_HIGHLIGHT_REGEX,
      isNavbarActive ? "navbar-highlight-active" : "navbar-highlight-flat",
    );
  }
  return contextHighlightClass;
}

export function getDefaultTabRadius(variant: TabVariant): string {
  return variant === "segmented" ? "rounded-lg" : "rounded-full";
}

const RADIUS_TOKEN_MAP: ReadonlyMap<string, string> = new Map([
  ["rounded-none", "0px"],
  ["rounded-xs", "var(--radius-xs)"],
  ["rounded-sm", "var(--radius-sm)"],
  ["rounded-md", "var(--radius-md)"],
  ["rounded-lg", "var(--radius-lg)"],
  ["rounded-xl", "var(--radius-xl)"],
  ["rounded-2xl", "var(--radius-2xl)"],
  ["rounded-3xl", "var(--radius-3xl)"],
  ["rounded-4xl", "var(--radius-4xl)"],
  ["rounded-full", "9999px"],
]);

const ARBITRARY_RADIUS_REGEX = /^rounded-\[([^\]]+)\]$/;

export function resolveBaseRadius(roundedClass: string): string {
  let resolved: string | undefined;
  for (const token of roundedClass.trim().split(/\s+/)) {
    if (!token || token.includes(":")) continue;
    const mapped = RADIUS_TOKEN_MAP.get(token);
    if (mapped !== undefined) {
      resolved = mapped;
      continue;
    }
    const arbitrary = ARBITRARY_RADIUS_REGEX.exec(token);
    if (arbitrary?.[1]) {
      resolved = arbitrary[1];
    }
  }
  return resolved ?? "var(--radius-lg)";
}

export function computeOuterHighlightStyle(
  roundedClass: string,
  width: number,
  height: number,
  willChange: boolean,
): CSSProperties {
  const safeWidth = Number.isFinite(width) && width > 0 ? width : 120;
  const safeHeight = Number.isFinite(height) && height > 0 ? height : 36;
  return {
    "--base-radius": resolveBaseRadius(roundedClass),
    "--pill-w": `${safeWidth}px`,
    "--pill-h": `${safeHeight}px`,
    willChange: willChange ? "transform" : "auto",
  } as CSSProperties;
}

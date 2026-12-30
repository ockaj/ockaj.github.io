import {
  type CSSProperties,
  type ReactNode,
  type MouseEvent,
  type Ref,
  type AllHTMLAttributes,
} from "react";
import { type MotionStyle } from "motion/react";

export const DEFAULT_STYLE: CSSProperties = {};

/** Glass card / surface variants for `InteractiveGlass` and `StaticGlass`. */
type GlassSurfaceVariant = "regular" | "clear" | "elevated";

/** Interactive button variants for `LiquidGlassButton`. */
type GlassButtonVariant =
  "glass" | "tinted" | "filled" | "elevated" | "clear" | "toolbar";

/** Internal union shared by Desktop/Mobile glass renderers. */
export type InternalGlassVariant = GlassSurfaceVariant | GlassButtonVariant;

type NonInteractiveHtmlProps =
  | "as"
  | "onClick"
  | "href"
  | "download"
  | "target"
  | "rel"
  | "type"
  | "disabled";

/**
 * Pure layout and glass styling properties.
 * Does not include physics or motion properties.
 */
interface StaticGlassProps extends Omit<
  AllHTMLAttributes<HTMLElement>,
  NonInteractiveHtmlProps
> {
  children?: ReactNode;
  as?: "div" | "span";
  className?: string;
  innerClassName?: string;
  style?: CSSProperties;
  roundedClass?: string;
  /** Glass surface material variant (`regular` frosted, `clear` transparent, `elevated` floating over content). */
  variant?: GlassSurfaceVariant;
  /** Optional CSS colour that tints the glass surface. */
  tint?: string;
  /** Enable backdrop blur (default `true`). Set `false` inside opaque modals/drawers or nested glass cards to avoid redundant GPU blur passes. */
  blur?: boolean;
}

/**
 * Interactive glass properties with physics and motion settings.
 */
interface InteractiveGlassProps extends Omit<StaticGlassProps, "as"> {
  as?: "div" | "button" | "a" | "article" | "span";
  href?: string;
  download?: string;
  target?: string;
  rel?: string;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
  ariaLabel?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  springScale?: boolean;
  magnetic?: boolean;
  magneticStrength?: number;
}

/**
 * Specialized interactive button and anchor properties.
 */
type GlassButtonProps = Omit<InteractiveGlassProps, "as" | "variant"> & {
  /** `glass` is clear; `tinted` is translucent accent glass; `filled` is solid accent fill; `elevated` floats over bright or busy content. */
  variant?: GlassButtonVariant;
};

export interface StaticGlassPropsWithRef extends StaticGlassProps {
  ref?: Ref<HTMLElement | null>;
}

export interface InteractiveGlassPropsWithRef extends InteractiveGlassProps {
  ref?: Ref<HTMLElement | null>;
}

export interface InternalInteractiveGlassPropsWithRef extends Omit<
  InteractiveGlassPropsWithRef,
  "variant"
> {
  variant?: InternalGlassVariant;
}

export interface GlassButtonPropsWithRef extends GlassButtonProps {
  ref?: Ref<HTMLElement | null>;
}

export interface LiquidGlassAnimationProps {
  whileTap?: unknown;
  transition?: unknown;
  onTapStart?: (event: PointerEvent | globalThis.MouseEvent | TouchEvent) => void;
  onTap?: () => void;
  onTapCancel?: () => void;
  onMouseEnter?: (e: MouseEvent<HTMLElement>) => void;
  onMouseMove?: (e: MouseEvent<HTMLElement>) => void;
  onMouseLeave?: (e: MouseEvent<HTMLElement>) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLElement>) => void;
  onKeyDown?: (e: React.KeyboardEvent<HTMLElement>) => void;
  onBlur?: (e: React.FocusEvent<HTMLElement>) => void;
}

export type LiquidGlassDomProps = Partial<
  Omit<AllHTMLAttributes<HTMLElement>, "style" | "onClick" | "onKeyDown">
>;

export interface LiquidGlassTagProps extends Omit<
  AllHTMLAttributes<HTMLElement>,
  "style"
> {
  href?: string;
  download?: string;
  target?: string;
  rel?: string;
  type?: string;
  tabIndex?: number;
  role?: string;
  "data-glass-variant"?: InternalGlassVariant;
  "data-glass-tint"?: "";
  style?: MotionStyle | CSSProperties;
  whileTap?: unknown;
  transition?: unknown;
  onTapStart?: (event: PointerEvent | globalThis.MouseEvent | TouchEvent) => void;
  onTap?: () => void;
  onTapCancel?: () => void;
}

export type TabOrientation = "horizontal" | "vertical";

export type TabVariant = "capsule" | "segmented";

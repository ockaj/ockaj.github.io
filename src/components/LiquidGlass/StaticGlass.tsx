import { type ElementType, type Ref } from "react";
import { cn } from "cn";
import { INNER_GLASS_STYLE } from "./internal/config";
import { type StaticGlassPropsWithRef } from "./internal/types";
import { resolveGlassVariantPresentation } from "./internal/liquidGlassUtils";
import { InnerBorderOverlay } from "./internal/LiquidGlassOverlays";

/**
 * Static glass surface with layout and styling properties.
 */
export function StaticGlass({
  children,
  as = "div",
  className = "",
  innerClassName = "",
  style,
  roundedClass = "rounded-full",
  variant,
  tint,
  ref,
  ...domProps
}: Readonly<StaticGlassPropsWithRef>) {
  const isInline = as === "span";
  const ContentTag = isInline ? "span" : "div";
  const Tag = as as ElementType;
  const { surfaceClasses, tintStyle, dataVariant, dataTint } =
    resolveGlassVariantPresentation(variant, tint);
  const resolvedStyle = tintStyle ? { ...tintStyle, ...style } : style;

  return (
    <Tag
      ref={ref as Ref<HTMLDivElement | HTMLSpanElement>}
      draggable={false}
      style={resolvedStyle}
      data-glass-variant={dataVariant}
      data-glass-tint={dataTint}
      className={cn(
        "group relative isolate inline-flex cursor-default items-center justify-center overflow-hidden shadow-glass select-none [-webkit-user-drag:none] [user-drag:none]",
        surfaceClasses,
        roundedClass,
        className,
      )}
      {...domProps}
    >
      <InnerBorderOverlay
        borderActiveClasses="bg-white/[0.015]"
        roundedClass={roundedClass}
        style={INNER_GLASS_STYLE}
      />
      <ContentTag
        className={cn(
          "relative z-30 size-full",
          isInline && "flex items-center justify-center gap-2 font-semibold",
          innerClassName,
        )}
      >
        {children}
      </ContentTag>
    </Tag>
  );
}

StaticGlass.displayName = "StaticGlass";

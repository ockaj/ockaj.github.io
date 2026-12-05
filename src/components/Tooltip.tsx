import { ReactNode } from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";
import { StaticGlass } from "./LiquidGlass/StaticGlass";
import { cn } from "cn";

interface TooltipProps {
  content: string;
  children: ReactNode;
}

export default function Tooltip({ content, children }: Readonly<TooltipProps>) {
  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger
        render={
          <button
            type="button"
            className="m-0 inline-flex cursor-help border-0 bg-transparent p-0 text-left focus-visible:outline-none"
            aria-label={content}
          />
        }
      >
        {children}
      </BaseTooltip.Trigger>
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner side="top" sideOffset={8} className="z-9999">
          <BaseTooltip.Popup
            render={
              <StaticGlass
                variant="elevated"
                roundedClass="rounded-xl"
                className={cn(
                  "pointer-events-none z-9999 max-w-xs px-3.5 py-2 shadow-drawer",
                  "origin-(--transform-origin) transition-slide duration-150 ease-out",
                  "data-starting-style:translate-y-1 data-starting-style:scale-95 data-starting-style:opacity-0",
                  "data-ending-style:translate-y-1 data-ending-style:scale-95 data-ending-style:opacity-0",
                  "data-instant:transition-none motion-reduce:transition-none",
                )}
                innerClassName="text-center text-sm leading-relaxed font-normal tracking-normal text-text-primary"
              />
            }
          >
            {content}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
}

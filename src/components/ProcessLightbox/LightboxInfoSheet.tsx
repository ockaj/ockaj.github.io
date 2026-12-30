import { Drawer } from "@base-ui/react/drawer";
import { X } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import type { ProcessViewMode } from "../../data/processItems";

interface LightboxInfoSheetProps {
  open: boolean;
  swipeDisabled?: boolean;
  title: string;
  description: string;
  mode: ProcessViewMode;
  specTags?: readonly string[];
  onOpenChange: (open: boolean) => void;
}

function LightboxInfoSheet({
  open,
  swipeDisabled = false,
  title,
  description,
  mode,
  specTags,
  onOpenChange,
}: Readonly<LightboxInfoSheetProps>) {
  const hasDetails = Boolean(specTags && specTags.length > 0);

  return (
    <Drawer.Root
      open={open}
      modal={false}
      swipeDirection="down"
      onOpenChange={onOpenChange}
    >
      {/* Native Base UI swipe-up zone across the lower third below the diagram */}
      <Drawer.SwipeArea
        disabled={swipeDisabled}
        swipeDirection="up"
        className="fixed inset-x-0 bottom-0 z-15 h-1/3"
      />

      <Drawer.Portal keepMounted>
        <Drawer.Viewport className="pointer-events-none fixed inset-0 z-120 flex items-end justify-center">
          <Drawer.Popup
            id="lightbox-info-sheet"
            className="drawer-sheet-popup pointer-events-auto w-full max-w-lg focus:outline-none"
          >
            <StaticGlass
              tint="hsl(var(--bg))"
              roundedClass="rounded-t-3xl rounded-b-none"
              className="w-full shadow-drawer"
              innerClassName="drawer-sheet-inner px-5 pt-2.5"
            >
              {/* Grabber */}
              <div
                aria-hidden="true"
                className="mx-auto mb-3 h-1 w-9 rounded-full bg-white/30"
              />

              <Drawer.Content className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <Drawer.Title className="min-w-0 text-lg font-semibold tracking-tight text-balance text-text-primary">
                    {title}
                  </Drawer.Title>

                  <Drawer.Close
                    render={
                      <LiquidGlassButton
                        variant="glass"
                        blur={false}
                        ariaLabel="Close diagram info"
                        className="control-size shrink-0 p-0 text-text-primary"
                      >
                        <X size={16} />
                      </LiquidGlassButton>
                    }
                  />
                </div>

                <Drawer.Description className="text-sm leading-relaxed text-pretty text-muted">
                  {description}
                </Drawer.Description>

                {hasDetails ? (
                  <div className="space-y-1.5 border-t border-white/10 pt-3">
                    <div className="flex items-center justify-between text-sm font-medium text-muted/80">
                      <span>
                        {mode === "optimized"
                          ? "Key improvements"
                          : "Identified issues"}
                      </span>
                      <span className="text-text-primary/90 capitalize">
                        {mode}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted/85">
                      {specTags?.map((tag, index) => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-2"
                        >
                          {index > 0 ? (
                            <span
                              aria-hidden="true"
                              className="text-white/25 select-none"
                            >
                              /
                            </span>
                          ) : null}
                          <span>{tag}</span>
                        </span>
                      ))}
                    </div>
                  </div>
                ) : null}
              </Drawer.Content>
            </StaticGlass>
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

export default LightboxInfoSheet;

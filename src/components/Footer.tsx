import { startTransition } from "react";
import { Activity, ArrowUp } from "./Icons";
import { LiquidGlassButton } from "./LiquidGlass/Button";
import { navigateTo } from "../hooks/useAppNavigation";
import { useAppStore } from "../store/useAppStore";
import { isConnectionConstrained } from "../utils/connection";
import { loadBpmnOverlay } from "../lazyComponents";

function scrollToTop(): void {
  navigateTo("home");
}

function handleBpmnPreload(): void {
  if (isConnectionConstrained()) return;
  void loadBpmnOverlay();
}

function handleOpenBpmn(): void {
  void loadBpmnOverlay();
  startTransition(() => {
    useAppStore.getState().openModal("bpmn");
  });
}

const CURRENT_YEAR = new Date().getFullYear();

function Footer({ inert }: Readonly<{ inert?: boolean }>) {
  return (
    <footer
      inert={inert}
      className="relative z-10 mx-auto w-full max-w-300 px-6 pb-safe-5 md:px-10 md:pb-safe-8 lg:px-16"
    >
      <div className="mb-4 h-px w-full bg-white/8 md:mb-5" />
      <div className="flex flex-col items-center justify-between gap-3 sm:flex-row sm:gap-4">
        {/* Copyright */}
        <div className="flex items-center gap-4 select-none">
          <p
            className="text-sm text-pretty text-muted"
            suppressHydrationWarning
          >
            © {CURRENT_YEAR} Ondrej Michal Očkaj
          </p>
        </div>

        {/* Footer actions */}
        <div className="flex items-center gap-2.5">
          <div className="hidden md:block">
            <LiquidGlassButton
              onClick={handleOpenBpmn}
              onPointerEnter={handleBpmnPreload}
              onPointerDown={handleBpmnPreload}
              onFocus={handleBpmnPreload}
              className="control-min-h p-optical-compact-2.5 text-sm pill-icon-start"
              ariaLabel="Open portfolio BPMN process map"
            >
              <span className="flex items-center gap-1.5">
                <Activity size={14} />
                Process Map
              </span>
            </LiquidGlassButton>
          </div>

          <LiquidGlassButton
            onClick={scrollToTop}
            className="group/top-btn control-min-h p-optical-compact-2.5 text-sm pill-icon-start"
            ariaLabel="Scroll back to top"
          >
            <span className="flex items-center gap-1.5">
              <ArrowUp
                size={14}
                className="transition-transform duration-300 group-hover/top-btn:-translate-y-0.5"
              />
              Back to Top
            </span>
          </LiquidGlassButton>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

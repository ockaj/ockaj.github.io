import { useEffect, useState, useRef } from "react";
import { m, AnimatePresence } from "motion/react";
import { Dialog } from "@base-ui/react/dialog";
import { Toast } from "@base-ui/react/toast";
import { X } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import BpmnHotkeyToast from "./BpmnHotkeyToast";
import BpmnDiagram from "./BpmnDiagram";
import { getSessionStorageItem, setSessionStorageItem } from "./bpmnStorage";
import {
  useIsMobile,
  usePrefersReducedMotion,
} from "../../hooks/useMediaQuery";
import { navigateTo, useModal } from "../../hooks/useAppNavigation";
import {
  modalVariants,
  getBackdropTransition,
} from "../../utils/motionVariants";

const BPMN_KEYS = new Set(["b", "p", "m", "n"]);
const BPMN_HOTKEY_TOAST_ID = "bpmn-hotkey-tip";

export default function BpmnOverlay() {
  const isMobile = useIsMobile();
  const prefersReducedMotion = usePrefersReducedMotion();
  const { isOpen, open, close } = useModal("bpmn");
  const typedBufferRef = useRef<string[]>([]);
  const popupRef = useRef<HTMLDivElement>(null);
  const [hotkeyToastManager] = useState(() => Toast.createToastManager());

  // Keyboard shortcut listener for 'B-P-M-N'
  useEffect(() => {
    if (isMobile) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore keypresses in input fields or textareas
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.getAttribute("contenteditable") === "true")
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (BPMN_KEYS.has(key)) {
        typedBufferRef.current = [...typedBufferRef.current, key].slice(-4);
        if (typedBufferRef.current.join("") === "bpmn") {
          open();
          typedBufferRef.current = [];
          hotkeyToastManager.close(BPMN_HOTKEY_TOAST_ID);
          setSessionStorageItem("bpmn_tip_dismissed", "true");
        }
      } else {
        typedBufferRef.current = [];
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isMobile, open, hotkeyToastManager]);

  // Show a brief toast notification on how to trigger if user spends time on the site (once per session)
  useEffect(() => {
    if (isOpen) {
      hotkeyToastManager.close(BPMN_HOTKEY_TOAST_ID);
      return;
    }

    if (isMobile || getSessionStorageItem("bpmn_tip_dismissed") === "true") {
      return;
    }

    const showTipTimer = setTimeout(() => {
      hotkeyToastManager.add({
        id: BPMN_HOTKEY_TOAST_ID,
        title: "Process Analyst Easter Egg",
      });
      setSessionStorageItem("bpmn_tip_dismissed", "true");
    }, 12000);

    return () => {
      clearTimeout(showTipTimer);
    };
  }, [isMobile, isOpen, hotkeyToastManager]);

  const handleTaskClick = (sectionId: string) => {
    close();
    navigateTo(sectionId);
  };

  if (typeof document === "undefined") return null;

  return (
    <>
      {/* Subtle Toast Tip */}
      <BpmnHotkeyToast toastManager={hotkeyToastManager} />

      {/* Full Screen Blueprint BPMN Overlay */}
      <Dialog.Root
        open={isOpen}
        modal
        disablePointerDismissal
        onOpenChange={(nextOpen) => {
          if (!nextOpen) {
            close();
          }
        }}
      >
        <AnimatePresence>
          {isOpen ? (
            <Dialog.Portal keepMounted>
              {/* Backdrop */}
              <Dialog.Backdrop
                onClick={close}
                render={
                  <m.div
                    initial={{ opacity: 0 }}
                    animate={{
                      opacity: 1,
                      transition: getBackdropTransition(prefersReducedMotion),
                    }}
                    exit={{
                      opacity: 0,
                      transition: getBackdropTransition(prefersReducedMotion),
                    }}
                    className="fixed inset-0 z-90 overscroll-contain bg-black/70 backdrop-blur-none md:backdrop-blur-sm"
                  />
                }
              />

              {/* Modal Viewport Container */}
              <Dialog.Viewport className="pointer-events-none fixed inset-0 z-100 flex items-center justify-center p-0 md:p-6 lg:p-8">
                <Dialog.Popup
                  ref={popupRef}
                  initialFocus={popupRef}
                  render={
                    <m.div
                      custom={{ prefersReducedMotion, isMobile }}
                      initial="hidden"
                      animate="visible"
                      exit="hidden"
                      variants={modalVariants}
                      className="pointer-events-auto relative z-10 flex size-full flex-col overflow-hidden rounded-none border-0 bg-surface/95 shadow-2xl backdrop-blur-2xl focus:outline-none md:h-90vh md:max-w-85vw md:rounded-3xl md:border md:border-white/10 2xl:max-w-340"
                      style={{
                        transformOrigin: "center center",
                        boxShadow:
                          "inset 0 1px 1px rgba(255, 255, 255, 0.15), 0 4px 20px rgba(0, 0, 0, 0.6)",
                      }}
                    />
                  }
                >
                  <div className="relative flex size-full flex-col">
                    {/* Specular sheen header overlay matching CV modal */}
                    <div className="pointer-events-none absolute inset-x-0 top-0 z-20 h-32 bg-linear-to-b from-white/5 to-transparent" />

                    {/* Part 1: Gridless Header Area */}
                    <div className="relative z-30 flex w-full shrink-0 items-center justify-between border-b border-white/8 p-5 md:px-8 md:py-5">
                      <div>
                        <Dialog.Title className="font-display text-lg text-text-primary md:text-2xl">
                          Portfolio System Operation Blueprint
                        </Dialog.Title>
                        <Dialog.Description className="mt-1 max-w-xl text-sm leading-relaxed text-pretty text-muted">
                          Click any user task box in the upper lane to navigate
                          directly to that section. Press{" "}
                          <span className="rounded-lg border border-white/10 bg-white/5 px-2 py-0.5 font-semibold tracking-wide text-accent">
                            ESC
                          </span>{" "}
                          or click close to dismiss.
                        </Dialog.Description>
                      </div>
                      <Dialog.Close
                        render={
                          <LiquidGlassButton
                            ariaLabel="Close model overlay"
                            className="size-10 shrink-0 p-0 md:size-11"
                          >
                            <X size={16} />
                          </LiquidGlassButton>
                        }
                      />
                    </div>

                    {/* Part 2: BPMN Diagram Core with Blueprint Grid */}
                    <div
                      className="custom-cv-scrollbar flex w-full flex-1 items-center justify-center overflow-auto p-4 select-none md:p-8"
                      style={{
                        backgroundImage: `
                            url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M 40 33 L 40 47 M 33 40 L 47 40' stroke='hsla(244, 75%25, 76%25, 0.12)' stroke-width='1'/%3E%3C/svg%3E"),
                            radial-gradient(circle, hsl(var(--text) / 0.035) 0.75px, transparent 0.75px)
                          `,
                        backgroundSize: "80px 80px, 20px 20px",
                        backgroundPosition: "center, center",
                      }}
                    >
                      <div
                        className="notranslate mx-auto flex w-full max-w-7xl items-center justify-center"
                        translate="no"
                      >
                        <BpmnDiagram onTaskClick={handleTaskClick} />
                      </div>
                    </div>
                  </div>
                </Dialog.Popup>
              </Dialog.Viewport>
            </Dialog.Portal>
          ) : null}
        </AnimatePresence>
      </Dialog.Root>
    </>
  );
}

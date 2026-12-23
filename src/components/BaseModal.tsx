import { useRef, type CSSProperties, type ReactNode } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { AnimatePresence, m } from "motion/react";
import DialogBackdrop from "./DialogBackdrop";
import { SurfaceSheenOverlay } from "./SurfaceSheenOverlay";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { modalVariants } from "../utils/motionVariants";

const MODAL_CONTAINER_STYLE: CSSProperties = {
  transformOrigin: "center center",
  contain: "layout style paint",
};

interface BaseModalProps {
  open: boolean;
  onClose: () => void;
  portalKey: string;
  viewportClassName: string;
  popupClassName: string;
  isMobile?: boolean;
  onExitComplete?: () => void;
  children: ReactNode;
}

export function BaseModal({
  open,
  onClose,
  portalKey,
  viewportClassName,
  popupClassName,
  isMobile = false,
  onExitComplete,
  children,
}: Readonly<BaseModalProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const popupRef = useRef<HTMLDivElement>(null);

  if (typeof document === "undefined") return null;

  return (
    <Dialog.Root
      open={open}
      modal
      disablePointerDismissal
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose();
        }
      }}
    >
      <AnimatePresence
        custom={{ prefersReducedMotion, isMobile }}
        onExitComplete={onExitComplete}
      >
        {open ? (
          <Dialog.Portal key={portalKey} keepMounted>
            <DialogBackdrop onClick={onClose} />

            <Dialog.Viewport className={viewportClassName}>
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
                    className={popupClassName}
                    style={MODAL_CONTAINER_STYLE}
                  />
                }
              >
                <SurfaceSheenOverlay />
                {children}
              </Dialog.Popup>
            </Dialog.Viewport>
          </Dialog.Portal>
        ) : null}
      </AnimatePresence>
    </Dialog.Root>
  );
}

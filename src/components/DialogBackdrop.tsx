import { Dialog } from "@base-ui/react/dialog";
import { m } from "motion/react";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { getBackdropTransition } from "../utils/motionVariants";

interface DialogBackdropProps {
  onClick?: () => void;
  className?: string;
}

const DEFAULT_BACKDROP_CLASS =
  "fixed inset-y-0 left-0 z-90 w-dvw overscroll-contain bg-black/70 backdrop-blur-none md:backdrop-blur-sm";

export default function DialogBackdrop({
  onClick,
  className = DEFAULT_BACKDROP_CLASS,
}: Readonly<DialogBackdropProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const transition = getBackdropTransition(prefersReducedMotion);

  return (
    <Dialog.Backdrop
      onClick={onClick}
      render={
        <m.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1, pointerEvents: "auto", transition }}
          exit={{ opacity: 0, pointerEvents: "none", transition }}
          className={className}
        />
      }
    />
  );
}

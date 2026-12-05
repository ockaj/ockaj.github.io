import { useEffect } from "react";
import { AnimatePresence, m } from "motion/react";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import { Tabs, Tab } from "../LiquidGlass/Tabs";
import {
  mobileMenuBackdropVariants,
  mobileMenuPanelVariants,
  mobileMenuItemVariants,
} from "../../utils/motionVariants";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { useAppStore } from "../../store/useAppStore";

interface NavLinkItem {
  id: string;
  label: string;
}

interface MobileMenuProps {
  isOpen: boolean;
  active: string;
  navLinks: readonly NavLinkItem[];
  onClose: () => void;
  onChange: (value: string) => void;
}

function MobileMenu({
  isOpen,
  active,
  navLinks,
  onClose,
  onChange,
}: Readonly<MobileMenuProps>) {
  const isMotionReduced = usePrefersReducedMotion();

  const allLinks: readonly NavLinkItem[] = [
    { id: "home", label: "Home" },
    ...navLinks,
    { id: "contact", label: "Contact" },
  ];

  useEffect(() => {
    document.documentElement.toggleAttribute("data-mobile-nav-open", isOpen);
    if (!isOpen) {
      return () =>
        document.documentElement.removeAttribute("data-mobile-nav-open");
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        useAppStore.getState().closeModal();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.documentElement.removeAttribute("data-mobile-nav-open");
    };
  }, [isOpen]);

  return (
    <>
      <AnimatePresence>
        {isOpen ? (
          <m.div
            key="mobile-menu-backdrop"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={mobileMenuBackdropVariants}
            custom={isMotionReduced}
            aria-hidden="true"
            className="fixed inset-x-0 top-0 -bottom-bleed z-40 touch-none bg-black/50 backdrop-blur-sm md:hidden"
            onClick={onClose}
          />
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen ? (
          <m.div
            key="mobile-nav-panel"
            variants={mobileMenuPanelVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            custom={isMotionReduced}
            style={{
              transformOrigin: "top",
            }}
            id="mobile-nav-panel"
            aria-label="Mobile Navigation"
            className="pointer-events-auto relative z-50 mt-2 w-72 md:hidden"
          >
            <StaticGlass
              variant="elevated"
              roundedClass="rounded-3xl"
              className="w-full shadow-drawer"
              innerClassName="no-scrollbar max-h-mobile-panel w-full overflow-y-auto overscroll-contain p-3"
            >
              <Tabs
                value={active}
                onChange={onChange}
                layoutId="active-mobile-nav-highlight"
                orientation="vertical"
                role={null}
                className="flex flex-col gap-1.5"
              >
                {allLinks.map((link) => (
                  <Tab
                    key={link.id}
                    value={link.id}
                    variants={mobileMenuItemVariants}
                    custom={isMotionReduced}
                    tabIndex={0}
                    className="relative z-10 flex w-full items-center justify-center rounded-full px-4 py-3.5 text-center text-sm font-semibold tracking-subtle text-muted transition-colors duration-300 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
                    activeClassName="text-text-primary"
                  >
                    <span>{link.label}</span>
                  </Tab>
                ))}
              </Tabs>
            </StaticGlass>
          </m.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export default MobileMenu;

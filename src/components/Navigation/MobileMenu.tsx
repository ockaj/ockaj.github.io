import { useEffect, useEffectEvent, type ComponentType } from "react";
import { AnimatePresence, m } from "motion/react";
import {
  Activity,
  BookOpen,
  Briefcase,
  HelpCircle,
  Home,
  Mail,
  Sparkles,
} from "../Icons";
import { Tabs, Tab } from "../LiquidGlass/Tabs";
import {
  mobileMenuBackdropVariants,
  mobileMenuPanelVariants,
  mobileMenuItemVariants,
} from "../../utils/motionVariants";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";

interface NavIconMap {
  readonly [key: string]: ComponentType<{ size?: number; className?: string }>;
}

const NAV_ICONS: NavIconMap = {
  home: Home,
  work: Briefcase,
  skills: Sparkles,
  processes: Activity,
  journal: BookOpen,
  faq: HelpCircle,
  contact: Mail,
};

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

  const onEscapeClose = useEffectEvent(onClose);

  useEffect(() => {
    document.documentElement.toggleAttribute("data-mobile-nav-open", isOpen);
    if (!isOpen) {
      return () =>
        document.documentElement.removeAttribute("data-mobile-nav-open");
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onEscapeClose();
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
            className="liquid-glass-elevated pointer-events-auto relative isolate z-50 mt-2 w-72 overflow-hidden rounded-3xl shadow-drawer md:hidden"
          >
            <span
              aria-hidden="true"
              className="liquid-glass-vertical-rim pointer-events-none absolute inset-0 z-0 rounded-3xl"
              style={{
                boxShadow:
                  "inset 0 1px 1px rgba(255, 255, 255, 0.15), inset 0 1.5px 2px -0.5px var(--color-dispersion-cyan), inset 0 -1.5px 2px -0.5px var(--color-dispersion-amber)",
              }}
            />
            <div className="no-scrollbar relative z-10 max-h-mobile-panel w-full overflow-y-auto overscroll-contain p-3">
              <Tabs
                value={active}
                onChange={onChange}
                layoutId="active-mobile-nav-highlight"
                orientation="vertical"
                role={null}
                className="flex flex-col gap-1.5"
              >
                {allLinks.map((link) => {
                  const NavIcon = NAV_ICONS[link.id];
                  return (
                    <Tab
                      key={link.id}
                      value={link.id}
                      variants={mobileMenuItemVariants}
                      custom={isMotionReduced}
                      tabIndex={0}
                      className="relative z-10 flex w-full items-center justify-start gap-3 rounded-full px-4 py-3.5 text-left text-sm font-semibold tracking-subtle text-muted transition-colors duration-300 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
                      activeClassName="text-text-primary"
                    >
                      {NavIcon ? (
                        <NavIcon size={16} className="shrink-0" />
                      ) : null}
                      <span>{link.label}</span>
                    </Tab>
                  );
                })}
              </Tabs>
            </div>
          </m.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}

export default MobileMenu;

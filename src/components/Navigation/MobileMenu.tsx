import {
  useEffect,
  useEffectEvent,
  useState,
  type ComponentType,
  type RefObject,
} from "react";
import { m } from "motion/react";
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
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

const HIDDEN_SURFACE_STYLE = {
  visibility: "hidden" as const,
  contentVisibility: "hidden" as const,
};

const PANEL_VISIBLE_STYLE = {
  transformOrigin: "top" as const,
};

const PANEL_HIDDEN_STYLE = {
  transformOrigin: "top" as const,
  ...HIDDEN_SURFACE_STYLE,
};

function MobileMenu({
  isOpen,
  active,
  navLinks,
  onClose,
  onChange,
  returnFocusRef,
}: Readonly<MobileMenuProps>) {
  const isMotionReduced = usePrefersReducedMotion();
  const [isHidden, setIsHidden] = useState(!isOpen);

  if (isOpen && isHidden) {
    setIsHidden(false);
  }

  const isSettledHidden = !isOpen && isHidden;
  let surfaceAnimate: "visible" | "hidden" | "exit" = "exit";
  if (isOpen) {
    surfaceAnimate = "visible";
  } else if (isSettledHidden) {
    surfaceAnimate = "hidden";
  }

  const allLinks: readonly NavLinkItem[] = [
    { id: "home", label: "Home" },
    ...navLinks,
    { id: "contact", label: "Contact" },
  ];

  const onEscapeClose = useEffectEvent(() => {
    onClose();
    returnFocusRef?.current?.focus();
  });

  useEffect(() => {
    if (!isOpen) {
      document.documentElement.removeAttribute("data-mobile-nav-open");
      return;
    }

    const rafId = requestAnimationFrame(() => {
      document.documentElement.setAttribute("data-mobile-nav-open", "");
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onEscapeClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("keydown", handleKeyDown);
      document.documentElement.removeAttribute("data-mobile-nav-open");
    };
  }, [isOpen]);

  const handlePanelAnimationComplete = (definition: unknown) => {
    if (definition === "exit" && !isOpen) {
      setIsHidden(true);
    }
  };

  return (
    <>
      <m.div
        initial="hidden"
        animate={surfaceAnimate}
        variants={mobileMenuBackdropVariants}
        custom={isMotionReduced}
        aria-hidden="true"
        style={isSettledHidden ? HIDDEN_SURFACE_STYLE : undefined}
        className="fixed inset-x-0 top-0 -bottom-bleed z-40 touch-none bg-black/50 backdrop-blur-sm md:hidden"
        onClick={onClose}
      />

      <m.div
        variants={mobileMenuPanelVariants}
        initial="hidden"
        animate={surfaceAnimate}
        custom={isMotionReduced}
        onAnimationComplete={handlePanelAnimationComplete}
        style={isSettledHidden ? PANEL_HIDDEN_STYLE : PANEL_VISIBLE_STYLE}
        inert={!isOpen}
        id="mobile-nav-panel"
        aria-label="Mobile Navigation"
        className="pointer-events-auto relative isolate z-50 mt-2 w-72 overflow-hidden rounded-3xl bg-surface/65 shadow-drawer backdrop-saturate-150 md:hidden"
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
    </>
  );
}

export default MobileMenu;

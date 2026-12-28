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
  backdropVariants,
  mobileMenuPanelVariants,
} from "../../utils/motionVariants";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { useAppStore } from "../../store/useAppStore";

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

const VISIBLE_SURFACE_STYLE = {
  visibility: "visible" as const,
};

const HIDDEN_SURFACE_STYLE = {
  visibility: "hidden" as const,
};

const PANEL_VISIBLE_STYLE = {
  transformOrigin: "top" as const,
  visibility: "visible" as const,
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
    if (!isOpen) return;

    const main = document.getElementById("main-content");
    const footer = document.querySelector("footer");
    if (main) main.inert = true;
    if (footer) footer.inert = true;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onEscapeClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (!useAppStore.getState().isLoading) {
        if (main) main.inert = false;
        if (footer) footer.inert = false;
      }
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
        variants={backdropVariants}
        custom={isMotionReduced}
        aria-hidden="true"
        style={isSettledHidden ? HIDDEN_SURFACE_STYLE : VISIBLE_SURFACE_STYLE}
        className="fixed inset-0 z-40 touch-none overflow-hidden overscroll-contain bg-bg/45 md:hidden"
        onClick={() => {
          onClose();
          returnFocusRef?.current?.focus();
        }}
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
        className="pointer-events-auto relative isolate z-50 mt-2 w-full max-w-85vw overflow-hidden rounded-3xl bg-surface/55 shadow-drawer ring-1 ring-white/8 backdrop-blur-xl backdrop-saturate-150 ring-inset md:hidden"
      >
        <span
          aria-hidden="true"
          className="liquid-glass-vertical-rim pointer-events-none absolute inset-0 z-0 rounded-3xl shadow-inner-glass"
        />
        <div className="no-scrollbar relative z-10 max-h-mobile-panel w-full overflow-y-auto overscroll-contain p-3">
          <Tabs
            value={active}
            onChange={onChange}
            layoutId="active-mobile-nav-highlight"
            orientation="vertical"
            roundedClass="rounded-xl"
            listRole={null}
            disableAnimation={isSettledHidden}
            className="flex flex-col gap-1.5"
          >
            {allLinks.map((link) => {
              const NavIcon = NAV_ICONS[link.id];
              return (
                <Tab
                  key={link.id}
                  value={link.id}
                  tabIndex={0}
                  className="relative z-10 flex w-full items-center justify-start gap-3 rounded-xl px-4 py-3.5 text-left text-sm font-semibold tracking-subtle text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
                  activeClassName="text-text-primary"
                >
                  {NavIcon ? <NavIcon size={20} className="shrink-0" /> : null}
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

import {
  useEffect,
  useEffectEvent,
  useState,
  type ComponentType,
  type RefObject,
} from "react";
import { cancelFrame, frame, m } from "motion/react";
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
import { mobileMenuPanelVariants } from "../../utils/motionVariants";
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
  navLinks: readonly NavLinkItem[];
  onClose: () => void;
  onChange: (value: string) => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

const SCROLL_DISMISS_THRESHOLD_PX = 12;

const HIDDEN_SURFACE_STYLE = {
  visibility: "hidden" as const,
};

const PANEL_VISIBLE_STYLE = {
  transformOrigin: "top right" as const,
  visibility: "visible" as const,
};

const PANEL_HIDDEN_STYLE = {
  transformOrigin: "top right" as const,
  ...HIDDEN_SURFACE_STYLE,
};

function MobileMenu({
  isOpen,
  navLinks,
  onClose,
  onChange,
  returnFocusRef,
}: Readonly<MobileMenuProps>) {
  const isMotionReduced = usePrefersReducedMotion();
  const [isHidden, setIsHidden] = useState(!isOpen);
  const [syncedActive, setSyncedActive] = useState(
    () => useAppStore.getState().activeSection,
  );
  const [isTabAnimEnabled, setIsTabAnimEnabled] = useState(isOpen);

  const isSettledHidden = !isOpen && isHidden;
  const active = useAppStore((state) =>
    isSettledHidden ? null : state.activeSection,
  );

  if (isOpen && isHidden) {
    setIsHidden(false);
  }
  if (active !== null && syncedActive !== active) {
    setSyncedActive(active);
  }
  if (isSettledHidden && isTabAnimEnabled) {
    setIsTabAnimEnabled(false);
  }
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

  const onScrollClose = useEffectEvent(() => {
    onClose();
  });

  useEffect(() => {
    if (!isOpen) return;

    let startY: number | null = null;

    const captureStartY = () => {
      startY = window.scrollY;
    };
    const enableTabAnim = () => {
      setIsTabAnimEnabled(true);
    };
    frame.read(captureStartY);
    frame.postRender(enableTabAnim);

    const checkScroll = () => {
      if (startY === null) {
        startY = window.scrollY;
        return;
      }
      if (Math.abs(window.scrollY - startY) > SCROLL_DISMISS_THRESHOLD_PX) {
        onScrollClose();
      }
    };

    const handleScroll = () => {
      frame.read(checkScroll);
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onEscapeClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll);
      cancelFrame(captureStartY);
      cancelFrame(enableTabAnim);
      cancelFrame(checkScroll);
    };
  }, [isOpen]);

  const handlePanelAnimationComplete = (definition: unknown) => {
    if (definition === "exit" && !isOpen) {
      setIsHidden(true);
    }
  };

  return (
    <>
      {isOpen ? (
        <div
          aria-hidden="true"
          className="pointer-events-auto fixed inset-0 z-40 md:hidden"
          onClick={() => {
            onClose();
            returnFocusRef?.current?.focus();
          }}
        />
      ) : null}

      <div className="pointer-events-none flex w-full justify-end md:hidden">
        <m.div
          variants={mobileMenuPanelVariants}
          initial="hidden"
          animate={surfaceAnimate}
          custom={isMotionReduced}
          onAnimationComplete={handlePanelAnimationComplete}
          style={isSettledHidden ? PANEL_HIDDEN_STYLE : PANEL_VISIBLE_STYLE}
          inert={!isOpen}
          id="mobile-nav-panel"
          className="pointer-events-auto relative isolate z-50 mt-2 w-56 max-w-full overflow-hidden rounded-3xl bg-surface/65 shadow-drawer ring-1 ring-white/10 backdrop-blur-xl backdrop-saturate-150 ring-inset"
        >
          <span
            aria-hidden="true"
            className="liquid-glass-vertical-rim pointer-events-none absolute inset-0 z-0 rounded-3xl shadow-inner-glass"
          />
          <div className="no-scrollbar relative z-10 max-h-mobile-panel w-full overflow-y-auto overscroll-contain p-3">
            <Tabs
              value={syncedActive}
              onChange={onChange}
              layoutId="active-mobile-nav-highlight"
              orientation="vertical"
              roundedClass="rounded-xl"
              listRole={null}
              disableAnimation={isSettledHidden || !isTabAnimEnabled}
              className="flex flex-col gap-1"
            >
              {allLinks.map((link) => {
                const NavIcon = NAV_ICONS[link.id];
                return (
                  <Tab
                    key={link.id}
                    value={link.id}
                    tabIndex={0}
                    className="relative z-10 flex w-full items-center justify-start gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm font-medium tracking-subtle text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
                    activeClassName="font-semibold text-text-primary"
                  >
                    {NavIcon ? (
                      <NavIcon size={18} className="shrink-0" />
                    ) : null}
                    <span>{link.label}</span>
                  </Tab>
                );
              })}
            </Tabs>
          </div>
        </m.div>
      </div>
    </>
  );
}

export default MobileMenu;

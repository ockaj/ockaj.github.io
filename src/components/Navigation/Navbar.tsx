import { useEffect, useState, useRef } from "react";
import { m } from "motion/react";
import { Avatar } from "@base-ui/react/avatar";
import { Menu, X } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { DraggableTabs, DraggableTab } from "../LiquidGlass/DraggableTabs";
import {
  useIsMobile,
  usePrefersReducedMotion,
} from "../../hooks/useMediaQuery";
import { useModal, navigateTo } from "../../hooks/useAppNavigation";
import { useAppStore } from "../../store/useAppStore";
import { cn } from "cn";
import { PRIMARY_NAV_LINKS } from "../../constants/sections";
import { preloadSectionChunk } from "../../lazyComponents";
import { SPRING } from "../../utils/springConfig";
import { REDUCED_MOTION_TRANSITION } from "../../utils/motionVariants";
import MobileMenu from "./MobileMenu";

const ICON_SHOWN = { opacity: 1, scale: 1 } as const;
const ICON_HIDDEN = { opacity: 0, scale: 0.25 } as const;
const ICON_HIDDEN_REDUCED = { opacity: 0, scale: 1 } as const;

function getCloseIconAnim(isOpen: boolean, isMotionReduced: boolean) {
  if (isOpen) return ICON_SHOWN;
  return isMotionReduced ? ICON_HIDDEN_REDUCED : ICON_HIDDEN;
}

function getMenuIconAnim(isOpen: boolean, isMotionReduced: boolean) {
  if (!isOpen) return ICON_SHOWN;
  return isMotionReduced ? ICON_HIDDEN_REDUCED : ICON_HIDDEN;
}

function NavbarHomeContent() {
  return (
    <>
      <Avatar.Root
        aria-hidden="true"
        className="relative z-10 flex size-6 shrink-0 items-center justify-center overflow-hidden rounded-full border border-white/5 bg-bg"
      >
        <Avatar.Image
          src="https://avatars.githubusercontent.com/u/36997301?v=4&s=24"
          alt=""
          width={24}
          height={24}
          className="size-full object-cover"
        />
        <Avatar.Fallback
          delay={500}
          className="font-display text-sm leading-none font-semibold tracking-normal text-accent select-none"
        >
          OMO
        </Avatar.Fallback>
      </Avatar.Root>

      <span className="max-w-35 truncate py-0.5 text-sm leading-5 font-semibold xs:max-w-none">
        Ondrej Michal Očkaj
      </span>
    </>
  );
}

function setCapsuleScrolling(
  capsule: HTMLDivElement | null,
  scrolling: boolean,
) {
  if (!capsule) return;
  if (scrolling) {
    capsule.setAttribute("data-scrolling", "true");
  } else {
    capsule.removeAttribute("data-scrolling");
  }
}

function DesktopNavbarCapsule({
  capsuleRef,
  scrolled,
  active,
  onNav,
}: Readonly<{
  capsuleRef: React.RefObject<HTMLDivElement | null>;
  scrolled: boolean;
  active: string;
  onNav: (id: string) => void;
}>) {
  return (
    <div
      ref={capsuleRef}
      className={cn(
        "navbar-capsule pointer-events-auto relative isolate z-50 flex w-auto max-w-95vw items-center justify-start gap-1.5 overflow-visible rounded-full bg-surface/40 p-1.5 backdrop-blur-md backdrop-saturate-150",
        scrolled && "bg-surface/60",
      )}
    >
      <DraggableTabs
        value={active}
        onChange={onNav}
        layoutId="active-nav-highlight"
        listRole={null}
        className="flex items-center gap-1 md:gap-1.5"
      >
        {/* Home Button (Avatar + Name) */}
        <DraggableTab
          value="home"
          tabIndex={0}
          highlightClassName="hidden md:block"
          className="relative z-10 flex items-center gap-2 rounded-full py-1.5 pr-3 pl-1.5 text-sm text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset md:py-2.5 md:pr-4 md:pl-2.5"
          activeClassName="text-text-primary"
          aria-label="Ondrej Michal Očkaj, Home"
        >
          <NavbarHomeContent />
        </DraggableTab>

        {/* Nav links (Desktop Only) */}
        <div className="hidden items-center gap-0.5 md:flex">
          {PRIMARY_NAV_LINKS.map((link) => (
            <DraggableTab
              key={link.id}
              value={link.id}
              tabIndex={0}
              onPointerEnter={() => {
                void preloadSectionChunk(link.id);
              }}
              onFocus={() => {
                void preloadSectionChunk(link.id);
              }}
              className="relative z-10 rounded-full px-3 py-1.5 text-sm text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset md:px-4.75 md:py-3"
              activeClassName="text-text-primary"
            >
              <span>{link.label}</span>
            </DraggableTab>
          ))}

          {/* Contact link (Desktop Only) */}
          <DraggableTab
            value="contact"
            tabIndex={0}
            className="relative z-10 rounded-full px-3 py-1.5 text-sm text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset md:px-4.75 md:py-3"
            activeClassName="text-text-primary"
          >
            <span>Contact</span>
          </DraggableTab>
        </div>
      </DraggableTabs>
    </div>
  );
}

function MobileNavbarCapsules({
  barRef,
  toggleButtonRef,
  scrolled,
  active,
  isOpen,
  isMotionReduced,
  onNav,
  onToggle,
}: Readonly<{
  barRef: React.RefObject<HTMLDivElement | null>;
  toggleButtonRef: React.RefObject<HTMLButtonElement | null>;
  scrolled: boolean;
  active: string;
  isOpen: boolean;
  isMotionReduced: boolean;
  onNav: (id: string) => void;
  onToggle: () => void;
}>) {
  return (
    <div
      ref={barRef}
      className="relative z-50 flex w-full items-center justify-between gap-3"
    >
      <LiquidGlassButton
        variant="glass"
        roundedClass="rounded-full"
        type="button"
        onClick={() => onNav("home")}
        data-scrolled={scrolled ? "true" : undefined}
        aria-label="Ondrej Michal Očkaj, Home"
        aria-current={active === "home" ? "page" : undefined}
        className={cn(
          "navbar-glass-btn pointer-events-auto relative z-50 control-min-h min-w-0 py-0 pr-4.5 pl-3 text-sm backdrop-blur-md backdrop-saturate-150",
          active === "home" ? "text-text-primary" : "text-muted",
        )}
        innerClassName="flex min-w-0 items-center gap-2"
      >
        <NavbarHomeContent />
      </LiquidGlassButton>

      <LiquidGlassButton
        ref={toggleButtonRef}
        variant="glass"
        roundedClass="rounded-full"
        type="button"
        onClick={onToggle}
        data-scrolled={scrolled ? "true" : undefined}
        aria-label={isOpen ? "Close menu" : "Open menu"}
        aria-expanded={isOpen}
        aria-controls={isOpen ? "mobile-nav-panel" : undefined}
        className="navbar-glass-btn pointer-events-auto relative z-50 control-size shrink-0 p-0 text-text-primary backdrop-blur-md backdrop-saturate-150"
      >
        <span className="pointer-events-none relative flex size-5 items-center justify-center">
          <m.span
            className="absolute inset-0 flex items-center justify-center"
            initial={false}
            animate={getCloseIconAnim(isOpen, isMotionReduced)}
            transition={
              isMotionReduced ? REDUCED_MOTION_TRANSITION : SPRING.snappyMenu
            }
          >
            <X size={18} />
          </m.span>
          <m.span
            className="absolute inset-0 flex items-center justify-center"
            initial={false}
            animate={getMenuIconAnim(isOpen, isMotionReduced)}
            transition={
              isMotionReduced ? REDUCED_MOTION_TRANSITION : SPRING.snappyMenu
            }
          >
            <Menu size={18} />
          </m.span>
        </span>
      </LiquidGlassButton>
    </div>
  );
}

export default function Navbar({ inert }: Readonly<{ inert?: boolean }>) {
  const isMobile = useIsMobile();
  const isMotionReduced = usePrefersReducedMotion();
  const localSentinelRef = useRef<HTMLDivElement>(null);
  const capsuleRef = useRef<HTMLDivElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  const active = useAppStore((state) => state.activeSection);
  const isLoading = useAppStore((state) => state.isLoading);
  const {
    isOpen: isNavModalOpen,
    open: openNavModal,
    close: closeNavModal,
  } = useModal("nav");
  const isOpen = isMobile && isNavModalOpen;

  const [scrolled, setScrolled] = useState(false);

  const isScrollingRef = useRef(false);

  useEffect(() => {
    if (!isMobile && isNavModalOpen) {
      closeNavModal();
    }
  }, [isMobile, isNavModalOpen, closeNavModal]);

  useEffect(() => {
    if (!isMobile) return;
    const capsule = capsuleRef.current;
    const supportsScrollEnd = "onscrollend" in window;
    let t = 0;

    const handleScrollEnd = () => {
      isScrollingRef.current = false;
      setCapsuleScrolling(capsule, false);
    };

    const handleScroll = () => {
      if (!isScrollingRef.current) {
        isScrollingRef.current = true;
        setCapsuleScrolling(capsule, true);
      }
      if (!supportsScrollEnd) {
        clearTimeout(t);
        t = window.setTimeout(handleScrollEnd, 120);
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    if (supportsScrollEnd) {
      window.addEventListener("scrollend", handleScrollEnd, { passive: true });
    }
    return () => {
      window.removeEventListener("scroll", handleScroll);
      if (supportsScrollEnd) {
        window.removeEventListener("scrollend", handleScrollEnd);
      }
      clearTimeout(t);
      isScrollingRef.current = false;
      setCapsuleScrolling(capsule, false);
    };
  }, [isMobile]);

  // Track scroll depth for the navbar backdrop collapse effect
  useEffect(() => {
    const sentinel = localSentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => setScrolled(!entry.isIntersecting),
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const handleToggle = () => {
    if (isOpen) {
      closeNavModal();
    } else {
      openNavModal();
    }
  };

  const handleNav = (id: string) => {
    closeNavModal();
    navigateTo(id);
  };

  return (
    <>
      <div
        ref={localSentinelRef}
        className="pointer-events-none absolute top-25 left-0 size-px opacity-0"
      />
      <nav
        aria-label="Main Navigation"
        inert={inert}
        className="pointer-events-none fixed inset-x-0 top-0 z-50 flex flex-col items-center px-4 pt-safe-4 md:pt-6"
      >
        {isMobile ? (
          <MobileNavbarCapsules
            barRef={capsuleRef}
            toggleButtonRef={toggleButtonRef}
            scrolled={scrolled}
            active={active}
            isOpen={isOpen}
            isMotionReduced={isMotionReduced}
            onNav={handleNav}
            onToggle={handleToggle}
          />
        ) : (
          <DesktopNavbarCapsule
            capsuleRef={capsuleRef}
            scrolled={scrolled}
            active={active}
            onNav={handleNav}
          />
        )}

        {/* Mobile Menu Dropdown Panel (Mobile Only, mounted once after load) */}
        {isMobile && (!isLoading || isOpen) ? (
          <MobileMenu
            isOpen={isOpen}
            active={active}
            navLinks={PRIMARY_NAV_LINKS}
            onClose={closeNavModal}
            onChange={handleNav}
            returnFocusRef={toggleButtonRef}
          />
        ) : null}
      </nav>
    </>
  );
}

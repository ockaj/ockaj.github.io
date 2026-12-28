import {
  startTransition,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { FileText } from "./Icons";
import { animate, m, scroll } from "motion/react";
import { LiquidGlassButton } from "./LiquidGlass/Button";
import BpmnNodeBadge from "./Bpmn/BpmnNodeBadge";
import {
  useIsMobile,
  useIsTouchDevice,
  usePrefersReducedMotion,
} from "../hooks/useMediaQuery";
import { useAppStore } from "../store/useAppStore";
import { navigateTo } from "../hooks/useAppNavigation";

import { loadPdfViewerModal } from "../lazyComponents";
import { CV_PDF_PATH } from "../constants/contact";
import { isConnectionConstrained } from "../utils/connection";
import { prefetchAsset } from "../utils/quicklink";
import {
  heroContainerVariants,
  heroNameVariants,
  heroItemVariants,
  heroScrollIndicatorVariants,
  heroScrollCircleVariants,
  heroScrollLineVariants,
  heroScrollArrowVariants,
} from "../utils/motionVariants";

const CV_BUTTON_ICON = <FileText size={16} />;

const EYEBROW_BADGE = <BpmnNodeBadge type="start-event-none" />;

function HeroScrollIndicatorDesktop({
  prefersReducedMotion,
}: {
  readonly prefersReducedMotion: boolean;
}) {
  const [isPastThreshold, setIsPastThreshold] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const indicator = indicatorRef.current;
    if (!sentinel || !indicator) return;

    const anim = animate(
      indicator,
      prefersReducedMotion
        ? { opacity: [1, 0] }
        : {
            opacity: [1, 0],
            transform: ["translateY(0px)", "translateY(15px)"],
          },
      { ease: "linear" },
    );
    const stopScroll = scroll(anim, {
      target: sentinel,
      offset: ["start start", "end start"],
    });

    return () => {
      stopScroll();
      anim.cancel();
    };
  }, [prefersReducedMotion]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const past = !entry.isIntersecting;
        setIsPastThreshold((prev) => (prev === past ? prev : past));
      },
      { threshold: 0 },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const shouldAnimate = !prefersReducedMotion && !isPastThreshold;

  return (
    <>
      <div
        ref={sentinelRef}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-37.5 w-px"
      />
      <m.a
        ref={indicatorRef}
        href="#work"
        aria-label="Scroll process flow"
        className="group mt-8 hidden cursor-pointer flex-col items-center gap-2.5 self-center rounded-xl select-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-bg focus-visible:outline-none md:relative md:z-20 md:flex"
        variants={heroScrollIndicatorVariants}
        initial={prefersReducedMotion ? "idle" : "initial"}
        animate={shouldAnimate ? "animate" : "idle"}
        whileHover={prefersReducedMotion ? undefined : "hover"}
        onClick={(e) => {
          e.preventDefault();
          navigateTo("work");
        }}
      >
        <span className="text-sm font-medium text-muted/90 transition-colors duration-300 group-hover:text-accent">
          Flow
        </span>
        <svg
          width="24"
          height="50"
          viewBox="0 0 24 50"
          fill="none"
          className="stroke-accent"
          aria-hidden="true"
        >
          {/* Top Open Circle (BPMN Message Flow Start) */}
          <m.circle
            cx="12"
            cy="6"
            r="3"
            strokeWidth="1.5"
            fill="none"
            variants={heroScrollCircleVariants}
            style={{ transformOrigin: "12px 6px" }}
          />

          {/* Dashed Line */}
          <m.line
            x1="12"
            y1="10"
            x2="12"
            y2="34"
            strokeWidth="1.5"
            strokeDasharray="3 3"
            variants={heroScrollLineVariants}
          />

          {/* Bottom Open Arrowhead (BPMN Message Flow Target) */}
          <m.polygon
            points="8,36 12,44 16,36"
            strokeWidth="1.5"
            fill="none"
            strokeLinejoin="round"
            variants={heroScrollArrowVariants}
            style={{ transformOrigin: "12px 40px" }}
          />
        </svg>
      </m.a>
    </>
  );
}

function Hero() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const isTouchDevice = useIsTouchDevice();
  const isLoading = useAppStore((state) => state.isLoading);

  const handleCvPreload = () => {
    if (isConnectionConstrained()) return;
    startTransition(() => {
      useAppStore.getState().mountCv();
    });
    void loadPdfViewerModal();
    if (!isMobile) {
      void prefetchAsset(CV_PDF_PATH);
    }
  };

  const handleViewCv = () => {
    void loadPdfViewerModal();
    startTransition(() => {
      useAppStore.getState().openModal("cv");
    });
  };

  const handleViewWork = (e: MouseEvent<HTMLElement>) => {
    e.preventDefault();
    navigateTo("work");
  };

  return (
    <section className="relative flex min-h-svh w-full flex-col justify-center overflow-clip pt-24 pb-12 md:pt-28 md:pb-8">
      <m.div
        custom={prefersReducedMotion}
        variants={heroContainerVariants}
        initial="hidden"
        animate={isLoading ? "hidden" : "visible"}
        className="relative z-10 m-auto flex w-full max-w-350 flex-col items-center px-6 text-center md:items-start md:px-16 md:text-left lg:px-24"
      >
        {/* Eyebrow */}
        <m.p
          custom={prefersReducedMotion}
          variants={heroItemVariants}
          className="mb-4 flex items-center gap-2 text-base font-medium text-pretty text-muted/95 md:mb-6"
        >
          {EYEBROW_BADGE}
          Business Analyst Portfolio
        </m.p>

        {/* Name */}
        <m.h1
          custom={prefersReducedMotion}
          variants={heroNameVariants}
          initial="hidden"
          animate={isLoading ? "hidden" : "visible"}
          className="mb-5 pb-1 font-display text-headline-hero leading-display tracking-tight text-balance text-text-primary italic sm:mb-6 sm:pb-2"
        >
          Ondrej Michal Očkaj
        </m.h1>

        {/* Role line */}
        <m.p
          custom={prefersReducedMotion}
          variants={heroItemVariants}
          className="mb-4 max-w-full text-base leading-relaxed text-balance text-muted md:text-lg"
        >
          Based in Slovakia, focusing on{" "}
          <span className="font-semibold text-text-primary">
            Business &amp; Process Analysis.
          </span>
        </m.p>

        {/* Description */}
        <m.p
          custom={prefersReducedMotion}
          variants={heroItemVariants}
          className="mb-10 max-w-md text-base leading-relaxed text-balance text-muted md:mb-12 md:max-w-xl md:text-lg"
        >
          AS-IS/TO-BE process mapping, BPMN 2.0 modeling in ADONIS, and
          enterprise software evaluation.
        </m.p>

        {/* CTA Buttons */}
        <m.div
          custom={prefersReducedMotion}
          variants={heroItemVariants}
          className="flex w-full max-w-xs flex-col items-stretch justify-center gap-3 sm:w-auto sm:max-w-none sm:flex-row sm:flex-wrap sm:items-center sm:gap-4 md:justify-start"
        >
          <span className="inline-flex w-full sm:w-auto">
            <LiquidGlassButton
              variant="tinted"
              onClick={handleViewCv}
              onPointerEnter={handleCvPreload}
              onPointerDown={handleCvPreload}
              onFocus={handleCvPreload}
              className="w-full p-optical-pill-3.5 pill-icon-start sm:w-auto sm:p-optical-pill-4"
              ariaLabel="View CV"
            >
              {CV_BUTTON_ICON}
              View CV
            </LiquidGlassButton>
          </span>
          <LiquidGlassButton
            href="#work"
            className="w-full p-optical-pill-3.5 sm:w-auto sm:p-optical-pill-4"
            ariaLabel="View Case Studies"
            onClick={handleViewWork}
          >
            View Case Studies
          </LiquidGlassButton>
        </m.div>
      </m.div>

      {!isMobile && !isTouchDevice ? (
        <HeroScrollIndicatorDesktop
          prefersReducedMotion={prefersReducedMotion}
        />
      ) : null}
    </section>
  );
}

export default Hero;

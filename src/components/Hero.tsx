import { useEffect, useRef, useState, type MouseEvent } from "react";
import { FileText } from "./Icons";
import {
  m,
  useInView,
  usePageInView,
  useScroll,
  useTransform,
  useMotionValueEvent,
} from "motion/react";
import "slot-text/style.css";
import { SlotText } from "slot-text/react";
import { LiquidGlassButton } from "./LiquidGlass/Button";
import BpmnNodeBadge from "./Bpmn/BpmnNodeBadge";
import { useIsMobile, usePrefersReducedMotion } from "../hooks/useMediaQuery";
import { useAppStore } from "../store/useAppStore";
import { navigateTo } from "../hooks/useAppNavigation";

import { loadPdfViewerModal } from "../lazyComponents";
import { prefetchAsset } from "../utils/quicklink";
import { SPRING } from "../utils/springConfig";
import {
  heroContainerVariants,
  heroNameVariants,
  heroItemVariants,
  heroScrollIndicatorVariants,
  heroScrollCircleVariants,
  heroScrollLineVariants,
  heroScrollArrowVariants,
} from "../utils/motionVariants";

const HERO_NAME_INITIAL_MOTION = { opacity: 1, y: 24, scale: 0.98 };
const HERO_NAME_INITIAL_REDUCED = { opacity: 1, y: 0, scale: 1 };

const CV_BUTTON_ICON = <FileText size={16} />;

const EYEBROW_BADGE = <BpmnNodeBadge type="start-event-none" />;

const SPECIALIZATIONS = [
  "Process Analyst",
  "Digital Transformer",
  "Solution Designer",
  "Enterprise Consultant",
];

const SLOT_TEXT_OPTIONS = {
  direction: "down" as const,
  skipUnchanged: false,
  duration: 350,
  stagger: 50,
  bounce: 0.2,
  easing: "cubic-bezier(0.22, 1, 0.36, 1)",
};

interface RotatingSpecializationProps {
  prefersReducedMotion: boolean | null;
  isHeroInView: boolean;
}

const getNextRoleIndex = (i: number) => (i + 1) % SPECIALIZATIONS.length;

function RotatingSpecialization({
  prefersReducedMotion,
  isHeroInView,
}: Readonly<RotatingSpecializationProps>) {
  const [roleIndex, setRoleIndex] = useState(0);
  const isPageInView = usePageInView();

  useEffect(() => {
    if (!isPageInView || !isHeroInView || prefersReducedMotion) return;

    const interval = setInterval(() => {
      setRoleIndex(getNextRoleIndex);
    }, 2500);

    return () => clearInterval(interval);
  }, [isPageInView, isHeroInView, prefersReducedMotion]);

  if (prefersReducedMotion) {
    return (
      <span className="block whitespace-nowrap sm:inline">
        {SPECIALIZATIONS[0]}.
      </span>
    );
  }

  return (
    <span className="block whitespace-nowrap sm:inline">
      <SlotText
        text={SPECIALIZATIONS[roleIndex] + "."}
        options={SLOT_TEXT_OPTIONS}
      />
    </span>
  );
}

function HeroScrollIndicatorDesktop({
  prefersReducedMotion,
}: {
  readonly prefersReducedMotion: boolean | null;
}) {
  const { scrollY } = useScroll();
  const scrollOpacity = useTransform(scrollY, [0, 150], [1, 0]);
  const scrollYOffset = useTransform(scrollY, [0, 150], [0, 15]);
  const [isPastThreshold, setIsPastThreshold] = useState(false);

  useMotionValueEvent(scrollY, "change", (latest) => {
    const past = latest > 150;
    setIsPastThreshold((prev) => (prev === past ? prev : past));
  });

  const shouldAnimate = !prefersReducedMotion && !isPastThreshold;

  return (
    <m.a
      href="#work"
      aria-label="Scroll process flow"
      className="group hidden cursor-pointer flex-col items-center gap-2.5 rounded-xl select-none focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:ring-offset-2 focus-visible:ring-offset-black focus-visible:outline-none md:absolute md:bottom-8 md:left-1/2 md:z-20 md:flex md:-translate-x-1/2"
      style={{ opacity: scrollOpacity, y: scrollYOffset }}
      variants={heroScrollIndicatorVariants}
      initial="initial"
      animate={shouldAnimate ? "animate" : undefined}
      whileHover={prefersReducedMotion ? undefined : "hover"}
      transition={SPRING.hero}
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
  );
}

function Hero() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const isLoading = useAppStore((state) => state.isLoading);
  const sectionRef = useRef<HTMLElement>(null);
  const isHeroInView = useInView(sectionRef, { amount: "some" });
  const heroNameInitial = prefersReducedMotion
    ? HERO_NAME_INITIAL_REDUCED
    : HERO_NAME_INITIAL_MOTION;

  const handleCvPreload = () => {
    useAppStore.getState().mountCv();
    void loadPdfViewerModal();
    prefetchAsset("/cv/Ondrej_Michal_Ockaj_CV.pdf");
  };

  const handleViewCv = () => {
    void loadPdfViewerModal();
    useAppStore.getState().openModal("cv");
  };

  const handleViewWork = (e: MouseEvent<HTMLElement>) => {
    e.preventDefault();
    navigateTo("work");
  };

  return (
    <section
      ref={sectionRef}
      className="relative flex min-h-svh w-full items-center justify-center overflow-hidden pt-20 pb-12 md:py-0"
    >
      <m.div
        custom={prefersReducedMotion}
        variants={heroContainerVariants}
        initial="hidden"
        animate={isLoading ? "hidden" : "visible"}
        className="relative z-10 mx-auto flex w-full max-w-350 flex-col items-center px-6 text-center md:items-start md:px-16 md:text-left lg:px-24"
      >
        {/* Eyebrow */}
        <m.p
          variants={heroItemVariants}
          className="mb-4 flex items-center gap-2 text-base font-medium text-pretty text-muted/95 md:mb-6"
        >
          {EYEBROW_BADGE}
          Business Analyst Portfolio
        </m.p>

        {/* Name */}
        <m.h1
          variants={heroNameVariants}
          initial={heroNameInitial}
          animate={isLoading ? heroNameInitial : "visible"}
          className="leading-1.1 mb-5 pb-1 font-display text-headline-hero tracking-tight text-balance text-text-primary italic sm:mb-6 sm:pb-2"
        >
          Ondrej Michal Očkaj
        </m.h1>

        {/* Role line */}
        <m.p
          data-nosnippet
          variants={heroItemVariants}
          className="mb-4 max-w-full text-base leading-relaxed text-balance text-muted md:text-lg"
        >
          <span className="sr-only">
            Based in Slovakia, working as a Business Analyst &amp; Process
            Analyst.
          </span>
          <span aria-hidden="true">
            <span className="block sm:inline">
              Based in Slovakia, working as a{" "}
            </span>
            <span className="font-semibold text-text-primary">
              Business Analyst &amp;{" "}
              <RotatingSpecialization
                prefersReducedMotion={prefersReducedMotion}
                isHeroInView={isHeroInView}
              />
            </span>
          </span>
        </m.p>

        {/* Description */}
        <m.p
          variants={heroItemVariants}
          className="mb-10 max-w-md text-base leading-relaxed text-balance text-muted md:mb-12 md:max-w-xl md:text-lg"
        >
          Specializing in process analysis, BPMN modeling, and digital
          transformation solutions for enterprises.
        </m.p>

        {/* CTA Buttons */}
        <m.div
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
              className="w-full p-optical-pill-3.5 pill-icon-end sm:w-auto sm:p-optical-pill-4"
              ariaLabel="View CV"
            >
              View CV
              {CV_BUTTON_ICON}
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

      {!isMobile ? (
        <HeroScrollIndicatorDesktop
          prefersReducedMotion={prefersReducedMotion}
        />
      ) : null}
    </section>
  );
}

export default Hero;

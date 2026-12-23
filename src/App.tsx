import {
  Suspense,
  startTransition,
  useEffect,
  useState,
  type ComponentProps,
} from "react";
import { AnimatePresence, LazyMotion, domMax } from "motion/react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";

import LoadingScreen from "./components/LoadingScreen/LoadingScreen";
import Navbar from "./components/Navigation/Navbar";
import Hero from "./components/Hero";
import BpmnNodeBadge from "./components/Bpmn/BpmnNodeBadge";
import LazySection from "./components/LazySection";
import Aurora from "./components/Aurora/Aurora";
import ContactSection from "./components/ContactSection";
import Footer from "./components/Footer";
import { ErrorBoundary } from "./components/ErrorBoundary";

import {
  isMobileViewport,
  useIsMobile,
  usePrefersReducedMotion,
} from "./hooks/useMediaQuery";
import { useNavigation } from "./hooks/useAppNavigation";
import { useDynamicFavicon } from "./hooks/useDynamicFavicon";
import { useAppStore } from "./store/useAppStore";
import { isConnectionConstrained } from "./utils/connection";
import { requestIdle, cancelIdle } from "./utils/idleCallback";
import { prefetchAsset } from "./utils/quicklink";
import {
  CaseStudies,
  Skills,
  ProcessLibrary,
  Journal,
  Faq,
  LAZY_SECTION_IDS,
  preloadSectionChunk,
  PdfViewerModal,
  loadPdfViewerModal,
  BpmnOverlay,
  loadBpmnOverlay,
  TulipsOverlay,
} from "./lazyComponents";

interface AppSectionHeaderProps {
  badgeType: ComponentProps<typeof BpmnNodeBadge>["type"];
  title: string;
  subtitle: string;
}

function AppSectionHeader({
  badgeType,
  title,
  subtitle,
}: Readonly<AppSectionHeaderProps>) {
  return (
    <>
      <h2 className="mb-3 flex items-center gap-3 font-display text-headline-section leading-tight tracking-tight text-balance text-text-primary md:leading-none">
        <BpmnNodeBadge
          type={badgeType}
          size="heading"
          className="translate-y-0.5"
        />
        {title}
      </h2>
      <p className="max-w-xl text-sm leading-relaxed text-pretty text-muted md:text-base">
        {subtitle}
      </p>
    </>
  );
}

const BPMN_PRELOAD_DELAY_MS = 10_000;

function usePageLoaded(): boolean {
  const [isLoaded, setIsLoaded] = useState(
    () => typeof document !== "undefined" && document.readyState === "complete",
  );

  useEffect(() => {
    if (isLoaded) return;
    const handleLoad = () => setIsLoaded(true);
    window.addEventListener("load", handleLoad, { once: true });
    return () => window.removeEventListener("load", handleLoad);
  }, [isLoaded]);

  return isLoaded;
}

const completeLoading = () => {
  useAppStore.getState().completeLoading();
};

function DesktopBpmnOverlay() {
  const isMobile = useIsMobile();
  const isPageLoaded = usePageLoaded();
  const isBpmnOpen = useAppStore((state) => state.activeModal === "bpmn");
  const [hasMounted, setHasMounted] = useState(isBpmnOpen);

  if (isBpmnOpen && !hasMounted) {
    setHasMounted(true);
  }

  useEffect(() => {
    if (isMobile && useAppStore.getState().activeModal === "bpmn") {
      useAppStore.getState().closeModal();
    }
  }, [isMobile]);

  useEffect(() => {
    if (isMobile) return;

    let typed = "";
    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement;
      if (
        activeEl &&
        (activeEl.tagName === "INPUT" ||
          activeEl.tagName === "TEXTAREA" ||
          activeEl.getAttribute("contenteditable") === "true")
      ) {
        return;
      }

      const key = e.key.toLowerCase();
      if (key === "b" || key === "p" || key === "m" || key === "n") {
        typed = (typed + key).slice(-4);
        if (key === "b") {
          void loadBpmnOverlay();
          setHasMounted(true);
        }
        if (typed === "bpmn") {
          typed = "";
          useAppStore.getState().openModal("bpmn");
        }
      } else {
        typed = "";
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isMobile]);

  useEffect(() => {
    if (!isPageLoaded || isMobile || hasMounted || isConnectionConstrained()) {
      return;
    }

    let idleId: number | null = null;
    const preloadAndMount = () => {
      idleId = null;
      if (!isConnectionConstrained()) {
        void loadBpmnOverlay();
        startTransition(() => {
          setHasMounted(true);
        });
      }
    };

    const timerId = window.setTimeout(() => {
      idleId = requestIdle(preloadAndMount, { timeout: 2500 });
    }, BPMN_PRELOAD_DELAY_MS);

    return () => {
      window.clearTimeout(timerId);
      cancelIdle(idleId);
    };
  }, [isPageLoaded, isMobile, hasMounted]);

  if (isMobile || !hasMounted) return null;
  return (
    <ErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <BpmnOverlay />
      </Suspense>
    </ErrorBoundary>
  );
}

function CvModalBoundary() {
  const hasCvMounted = useAppStore((state) => state.hasCvMounted);
  const isLoading = useAppStore((state) => state.isLoading);

  useEffect(() => {
    if (isLoading || hasCvMounted || isConnectionConstrained()) return;

    let idleId: number | null = null;

    const scheduleWarmup = () => {
      idleId = requestIdle(
        () => {
          void loadPdfViewerModal();
          startTransition(() => {
            useAppStore.getState().mountCv();
          });
          if (!isMobileViewport()) {
            void prefetchAsset("/cv/Ondrej_Michal_Ockaj_CV.pdf");
          }
        },
        { timeout: 2500 },
      );
    };

    if (document.readyState === "complete") {
      scheduleWarmup();
    } else {
      window.addEventListener("load", scheduleWarmup, { once: true });
    }

    return () => {
      window.removeEventListener("load", scheduleWarmup);
      if (idleId !== null) {
        cancelIdle(idleId);
      }
    };
  }, [isLoading, hasCvMounted]);

  if (!hasCvMounted) return null;

  return (
    <ErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <PdfViewerModal />
      </Suspense>
    </ErrorBoundary>
  );
}

function EasterEggOverlay() {
  const isOpen = useAppStore((state) => state.activeModal === "bpmn-process");
  const [hasMounted, setHasMounted] = useState(isOpen);

  if (isOpen && !hasMounted) {
    setHasMounted(true);
  }

  if (!hasMounted) return null;

  return (
    <ErrorBoundary fallback={null}>
      <Suspense fallback={null}>
        <TulipsOverlay />
      </Suspense>
    </ErrorBoundary>
  );
}

function AuroraLayer() {
  const paused = useAppStore(
    (state) => state.isLoading || state.activeModal === "bpmn-process",
  );
  return <Aurora paused={paused} />;
}

function useSectionChunkWarmup(isLoading: boolean) {
  useEffect(() => {
    if (isLoading || isConnectionConstrained()) return;

    let cancelled = false;
    let idleId: number | null = null;

    const scheduleNext = (startIndex: number) => {
      if (cancelled || startIndex >= LAZY_SECTION_IDS.length) return;
      idleId = requestIdle(
        () => {
          idleId = null;
          if (cancelled) return;

          for (let i = startIndex; i < LAZY_SECTION_IDS.length; i += 1) {
            const pending = preloadSectionChunk(LAZY_SECTION_IDS[i]);
            if (pending) {
              const nextIndex = i + 1;
              void pending.finally(() => {
                scheduleNext(nextIndex);
              });
              return;
            }
          }
        },
        { timeout: 2000 },
      );
    };

    const startWarmup = () => {
      scheduleNext(0);
    };

    if (document.readyState === "complete") {
      startWarmup();
    } else {
      window.addEventListener("load", startWarmup, { once: true });
    }

    return () => {
      cancelled = true;
      window.removeEventListener("load", startWarmup);
      if (idleId !== null) {
        cancelIdle(idleId);
      }
    };
  }, [isLoading]);
}

function App() {
  const isLoading = useAppStore((state) => state.isLoading);
  const prefersReducedMotion = usePrefersReducedMotion();

  useNavigation(isLoading);
  useDynamicFavicon();
  useSectionChunkWarmup(isLoading);

  return (
    <LazyMotion features={domMax} strict>
      <AnimatePresence custom={prefersReducedMotion}>
        {isLoading ? (
          <LoadingScreen key="loading-screen" onComplete={completeLoading} />
        ) : null}
      </AnimatePresence>

      <AuroraLayer />

      <BaseTooltip.Provider delay={0} timeout={300}>
        <main
          id="main-content"
          inert={isLoading}
          className="relative z-10 font-body text-text-primary"
        >
          <Navbar />

          <div id="home">
            <Hero />
          </div>

          <LazySection
            id="work"
            bonesName="case-studies"
            headerClassName="mb-10 md:mb-14 relative z-30 px-6 md:px-10 lg:px-16"
            header={
              <AppSectionHeader
                badgeType="task"
                title="Case studies"
                subtitle="Mapping, auditing, and correcting institutional workflows into valid BPMN 2.0 models in ADONIS."
              />
            }
          >
            <CaseStudies />
          </LazySection>

          <LazySection
            id="skills"
            bonesName="skills"
            headerClassName="mb-10 md:mb-14 relative z-30 px-6 md:px-10 lg:px-16"
            header={
              <AppSectionHeader
                badgeType="gateway-or"
                title="Skills & competencies"
                subtitle="Modeling notations, enterprise tools, and analytical methods used across my projects."
              />
            }
          >
            <Skills />
          </LazySection>

          <LazySection
            id="processes"
            bonesName="processes"
            headerClassName="mb-10 md:mb-14 relative z-30 px-6 md:px-10 lg:px-16"
            header={
              <AppSectionHeader
                badgeType="subprocess-collapsed"
                title="BPMN & Process models"
                subtitle="Interactive AS-IS and TO-BE BPMN 2.0 diagrams comparing baseline and target workflows."
              />
            }
          >
            <ProcessLibrary />
          </LazySection>

          <LazySection
            id="journal"
            bonesName="journal"
            headerClassName="mb-10 md:mb-14 relative z-30 px-6 md:px-10 lg:px-16"
            header={
              <AppSectionHeader
                badgeType="intermediate-event-catch-message"
                title="Articles"
                subtitle="Technical notes on BPMN 2.0 modeling in ADONIS and process notation standards."
              />
            }
          >
            <Journal />
          </LazySection>

          <LazySection
            id="faq"
            bonesName="faq"
            headerClassName="mb-10 md:mb-14 relative z-30 px-6 md:px-10 lg:px-16"
            header={
              <AppSectionHeader
                badgeType="user-task"
                title="Frequently asked questions"
                subtitle="Key screening information on process projects, analysis methods, and roles."
              />
            }
          >
            <Faq />
          </LazySection>

          <ContactSection />
          <Footer />

          <CvModalBoundary />

          {!isLoading ? <DesktopBpmnOverlay /> : null}

          <EasterEggOverlay />
          <div
            id="footer-bottom-sentinel"
            aria-hidden="true"
            className="pointer-events-none h-px w-full"
          />
        </main>
      </BaseTooltip.Provider>
    </LazyMotion>
  );
}

export default App;

import { Suspense, useEffect, useState, type ComponentProps } from "react";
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

import { useIsMobile } from "./hooks/useMediaQuery";
import { useNavigation } from "./hooks/useAppNavigation";
import { useDynamicFavicon } from "./hooks/useDynamicFavicon";
import { useAppStore } from "./store/useAppStore";
import {
  CaseStudies,
  Skills,
  ProcessLibrary,
  Journal,
  Faq,
  PdfViewerModal,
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

const completeLoading = () => {
  useAppStore.getState().completeLoading();
};

function DesktopBpmnOverlay() {
  const isMobile = useIsMobile();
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
    if (isMobile || hasMounted) return;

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
          useAppStore.getState().openModal("bpmn");
        }
      } else {
        typed = "";
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    const tipMountTimer = setTimeout(() => {
      void loadBpmnOverlay();
      setHasMounted(true);
    }, 10000);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      clearTimeout(tipMountTimer);
    };
  }, [isMobile, hasMounted]);

  if (isMobile || !hasMounted) return null;
  return (
    <Suspense fallback={null}>
      <BpmnOverlay />
    </Suspense>
  );
}

function CvModalBoundary() {
  const hasCvMounted = useAppStore((state) => state.hasCvMounted);

  if (!hasCvMounted) return null;

  return (
    <Suspense fallback={null}>
      <PdfViewerModal />
    </Suspense>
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
    <Suspense fallback={null}>
      <TulipsOverlay />
    </Suspense>
  );
}

function AuroraLayer() {
  const paused = useAppStore(
    (state) => state.isLoading || state.activeModal === "bpmn-process",
  );
  return <Aurora paused={paused} />;
}

function App() {
  const isLoading = useAppStore((state) => state.isLoading);

  useNavigation(isLoading);
  useDynamicFavicon();

  return (
    <LazyMotion features={domMax} strict>
      <AnimatePresence mode="wait">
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
            headerClassName="mb-12 md:mb-16 relative z-30 px-6 md:px-10 lg:px-16"
            header={
              <AppSectionHeader
                badgeType="task"
                title="Process transformation projects"
                subtitle="Enterprise process modeling and ADONIS architecture grounded in audited institutional deliverables."
              />
            }
          >
            <CaseStudies />
          </LazySection>

          <LazySection
            id="skills"
            bonesName="skills"
            headerClassName="mb-8 md:mb-10 relative z-30 px-6 md:px-10 lg:px-16"
            header={
              <AppSectionHeader
                badgeType="gateway-or"
                title="Skills & competencies"
                subtitle="Comprehensive toolkit for process analysis, business transformation, and digital solutions."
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
                subtitle="Real-world enterprise process diagrams, workflows, and transformation models."
              />
            }
          >
            <ProcessLibrary />
          </LazySection>

          <LazySection
            id="journal"
            bonesName="journal"
            headerClassName="flex items-end justify-between mb-10 md:mb-14 px-6 md:px-10 lg:px-16"
            header={
              <div>
                <AppSectionHeader
                  badgeType="intermediate-event-catch-message"
                  title="Recent thought pieces"
                  subtitle="Analyzing process optimization, systems integrations, and enterprise digital transformation frameworks."
                />
              </div>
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
        </main>
      </BaseTooltip.Provider>
    </LazyMotion>
  );
}

export default App;

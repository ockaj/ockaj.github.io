import { startTransition, useState, useEffect } from "react";
import { m, AnimatePresence } from "motion/react";
import { Dialog } from "@base-ui/react/dialog";
import { X, Download, ExternalLink, FileText, Loader2 } from "../Icons";
import { BaseModal } from "../BaseModal";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { DraggableTabs, DraggableTab } from "../LiquidGlass/DraggableTabs";
import {
  useIsMobile,
  usePrefersReducedMotion,
} from "../../hooks/useMediaQuery";
import { useModal } from "../../hooks/useAppNavigation";
import { CV_PDF_PATH } from "../../constants/contact";
import { isConnectionConstrained } from "../../utils/connection";
import { prefetchAsset } from "../../utils/quicklink";
import { requestIdle, cancelIdle } from "../../utils/idleCallback";
import { pdfActionsVariants } from "../../utils/motionVariants";
import { InteractiveCvView } from "./InteractiveCvView";

function PdfModalTitle() {
  return (
    <div className="flex min-w-0 items-center gap-2.5 xs:gap-3">
      <div className="size-8 shrink-0 overflow-hidden rounded-full border border-white/10 bg-bg">
        <img
          src="https://avatars.githubusercontent.com/u/36997301?v=4&s=32"
          alt="Ondrej Michal Očkaj"
          width="32"
          height="32"
          loading="lazy"
          decoding="async"
          className="size-full object-cover"
        />
      </div>
      <div className="min-w-0">
        <Dialog.Title
          id="modal-title"
          className="truncate text-sm leading-tight font-semibold text-text-primary"
        >
          Ondrej Michal Očkaj
        </Dialog.Title>
        <p className="flex items-center gap-1 text-sm whitespace-nowrap text-muted">
          <FileText size={14} className="shrink-0 text-accent" />
          Curriculum Vitae
        </p>
      </div>
    </div>
  );
}

function PdfModalCloseButton() {
  return (
    <Dialog.Close
      render={
        <LiquidGlassButton
          blur={false}
          ariaLabel="Close CV Viewer"
          className="control-size p-0"
        >
          <X size={16} />
        </LiquidGlassButton>
      }
    />
  );
}

function PdfModalDownloadButton({ size }: Readonly<{ size: number }>) {
  return (
    <LiquidGlassButton
      blur={false}
      href={CV_PDF_PATH}
      download="Ondrej_Michal_Ockaj_CV.pdf"
      className="control-size p-0"
      ariaLabel="Download PDF CV"
    >
      <Download size={size} className="text-text-primary" />
    </LiquidGlassButton>
  );
}

function PdfModalMobileActions() {
  return (
    <div className="flex shrink-0 items-center gap-2 xs:gap-2.5 md:hidden">
      <PdfModalDownloadButton size={16} />
      <PdfModalCloseButton />
    </div>
  );
}

interface PdfModalDesktopActionsProps {
  activeTab: "pdf" | "interactive";
}

function PdfModalDesktopActions({
  activeTab,
}: Readonly<PdfModalDesktopActionsProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div className="relative hidden items-center gap-2 md:flex md:justify-self-end">
      <AnimatePresence
        mode="popLayout"
        initial={false}
        anchorX="right"
        custom={prefersReducedMotion}
      >
        {activeTab === "pdf" ? (
          <m.div
            key="pdf-actions"
            custom={prefersReducedMotion}
            variants={pdfActionsVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="flex items-center gap-2"
          >
            <PdfModalDownloadButton size={16} />

            <LiquidGlassButton
              blur={false}
              href={CV_PDF_PATH}
              target="_blank"
              rel="noopener noreferrer"
              className="control-size p-0"
              ariaLabel="Open CV PDF in new tab"
            >
              <ExternalLink size={16} className="text-text-primary" />
            </LiquidGlassButton>
          </m.div>
        ) : null}
      </AnimatePresence>

      <PdfModalCloseButton />
    </div>
  );
}

interface PdfModalTabsProps {
  activeTab: "pdf" | "interactive";
  onTabChange: (tab: "pdf" | "interactive") => void;
}

function PdfModalTabs({ activeTab, onTabChange }: Readonly<PdfModalTabsProps>) {
  return (
    <div className="hidden md:flex md:justify-self-center">
      <DraggableTabs
        value={activeTab}
        onChange={onTabChange}
        layoutId="active-viewer-tab"
        aria-label="CV view format"
        className="isolate grid grid-cols-2 items-center gap-0.5 rounded-full bg-surface/90 p-1 shadow-inset-border"
      >
        <DraggableTab
          id="tab-pdf"
          value="pdf"
          aria-controls="tabpanel-pdf"
          className="relative z-10 inline-flex toolbar-item-h items-center justify-center rounded-full px-4 text-sm font-semibold text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
          activeClassName="text-text-primary"
        >
          <span>PDF Document</span>
        </DraggableTab>
        <DraggableTab
          id="tab-interactive"
          value="interactive"
          aria-controls="tabpanel-interactive"
          className="relative z-10 inline-flex toolbar-item-h items-center justify-center rounded-full px-4 text-sm font-semibold text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none focus-visible:ring-inset"
          activeClassName="text-text-primary"
        >
          <span>Interactive CV</span>
        </DraggableTab>
      </DraggableTabs>
    </div>
  );
}

interface PdfDocumentPanelProps {
  isActive: boolean;
  isMobile: boolean;
}

function PdfDocumentPanel({
  isActive,
  isMobile,
}: Readonly<PdfDocumentPanelProps>) {
  const [pdfLoading, setPdfLoading] = useState(true);
  const [hasDeferredMount, setHasDeferredMount] = useState(false);
  const shouldMountPdf = !isMobile && (hasDeferredMount || isActive);

  const handlePdfLoaded = () => {
    setPdfLoading(false);
  };

  useEffect(() => {
    if (isMobile || shouldMountPdf || isConnectionConstrained()) return;

    let idleId: number | null = null;
    const timerId = window.setTimeout(() => {
      idleId = requestIdle(() => {
        if (!isConnectionConstrained()) {
          setHasDeferredMount(true);
        }
      });
    }, 350);

    return () => {
      window.clearTimeout(timerId);
      if (idleId !== null) {
        cancelIdle(idleId);
      }
    };
  }, [isMobile, shouldMountPdf]);

  return (
    <div
      role="tabpanel"
      id="tabpanel-pdf"
      aria-labelledby="tab-pdf"
      className={isActive ? "absolute inset-0 flex flex-col" : "hidden"}
    >
      {pdfLoading ? (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-bg/80">
          <div className="animate-spin">
            <Loader2 className="text-accent" size={32} />
          </div>
          <p className="text-sm text-muted">Loading PDF Document…</p>
        </div>
      ) : null}
      {shouldMountPdf ? (
        <object
          data={`${CV_PDF_PATH}#toolbar=0&navpanes=0&scrollbar=1`}
          type="application/pdf"
          className="relative z-10 size-full border-0"
          title="Ondrej Michal Ockaj CV"
          onLoad={handlePdfLoaded}
          onError={handlePdfLoaded}
        >
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-bg/85 p-4 text-center">
            <p className="text-sm text-muted">
              Your browser does not support PDF viewing in-page.
            </p>
            <LiquidGlassButton
              href={CV_PDF_PATH}
              download="Ondrej_Michal_Ockaj_CV.pdf"
              variant="filled"
              ariaLabel="Download CV PDF"
              className="p-optical-pill-3.5 text-sm font-semibold text-bg pill-icon-start"
            >
              <Download size={16} />
              Download CV PDF
            </LiquidGlassButton>
          </div>
        </object>
      ) : null}
    </div>
  );
}

interface PdfModalBodyProps {
  activeTab: "pdf" | "interactive";
  isMobile: boolean;
  cvLang: "en" | "sk";
  onLangChange: (lang: "en" | "sk") => void;
}

function PdfModalBody({
  activeTab,
  isMobile,
  cvLang,
  onLangChange,
}: Readonly<PdfModalBodyProps>) {
  return (
    <>
      {!isMobile ? (
        <PdfDocumentPanel isActive={activeTab === "pdf"} isMobile={isMobile} />
      ) : null}
      <div
        role={isMobile ? undefined : "tabpanel"}
        id="tabpanel-interactive"
        aria-labelledby={isMobile ? undefined : "tab-interactive"}
        className={
          activeTab === "interactive"
            ? "custom-cv-scrollbar absolute inset-0 overflow-y-auto overscroll-contain p-4 pb-safe-6 sm:p-6 md:p-8 md:pb-8 lg:p-12"
            : "hidden"
        }
      >
        <InteractiveCvView lang={cvLang} onLangChange={onLangChange} />
      </div>
    </>
  );
}

function PdfViewerModal() {
  const isMobile = useIsMobile();
  const { isOpen, close } = useModal("cv");
  const [activeTab, setActiveTab] = useState<"interactive" | "pdf">(
    "interactive",
  );
  const [cvLang, setCvLang] = useState<"en" | "sk">("en");
  const effectiveTab = isMobile ? "interactive" : activeTab;

  useEffect(() => {
    if (isOpen && !isMobile) {
      void prefetchAsset(CV_PDF_PATH);
    }
  }, [isOpen, isMobile]);

  return (
    <BaseModal
      open={isOpen}
      onClose={close}
      portalKey="cv-modal-portal"
      viewportClassName="pointer-events-none fixed inset-y-0 left-0 z-100 flex w-dvw items-center justify-center p-0 md:p-6 lg:p-8"
      popupClassName="pointer-events-auto relative z-10 flex size-full flex-col overflow-hidden rounded-none border-0 bg-surface shadow-modal focus:outline-none md:h-85vh md:max-w-5xl md:rounded-3xl md:border md:border-white/10 md:bg-surface/95"
    >
      <div className="flex size-full flex-col">
        {/* Header */}
        <div className="relative z-30 flex flex-col items-center justify-between gap-3 border-b border-white/8 px-4 pt-safe-4 pb-3 md:grid md:grid-cols-header md:items-center md:px-6 md:py-4">
          {/* Title, Avatar & Mobile Action Buttons */}
          <div className="flex w-full items-center justify-between gap-2 xs:gap-4 md:w-auto md:justify-self-start">
            <PdfModalTitle />
            <PdfModalMobileActions />
          </div>

          {/* Tab Selector */}
          <PdfModalTabs
            activeTab={effectiveTab}
            onTabChange={(nextTab) => {
              startTransition(() => {
                setActiveTab(nextTab);
              });
            }}
          />

          {/* Desktop Action Buttons */}
          <PdfModalDesktopActions activeTab={effectiveTab} />
        </div>

        {/* Viewer Body Content */}
        <div className="relative flex-1 overflow-hidden bg-bg/40">
          <PdfModalBody
            activeTab={effectiveTab}
            isMobile={isMobile}
            cvLang={cvLang}
            onLangChange={(nextLang) => {
              startTransition(() => {
                setCvLang(nextLang);
              });
            }}
          />
        </div>
      </div>
    </BaseModal>
  );
}

export default PdfViewerModal;

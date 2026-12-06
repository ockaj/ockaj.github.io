import { lazy } from "react";

export const CaseStudies = lazy(
  () => import("./components/CaseStudies/CaseStudies.tsx"),
);
export const Skills = lazy(() => import("./components/Skills.tsx"));
export const ProcessLibrary = lazy(
  () => import("./components/ProcessLibrary/ProcessLibrary.tsx"),
);
export const Journal = lazy(() => import("./components/Journal/Journal.tsx"));
export const Faq = lazy(() => import("./components/Faq/Faq.tsx"));
export const loadPdfViewerModal = () =>
  import("./components/PdfViewerModal/PdfViewerModal.tsx");
export const PdfViewerModal = lazy(loadPdfViewerModal);
export const loadBpmnOverlay = () =>
  import("./components/Bpmn/BpmnOverlay.tsx");
export const BpmnOverlay = lazy(loadBpmnOverlay);
export const TulipsOverlay = lazy(
  () => import("./easterEgg/TulipsOverlay.tsx"),
);

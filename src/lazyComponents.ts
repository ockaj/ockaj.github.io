import { lazy } from "react";
import { isConnectionConstrained } from "./utils/connection";

const loadCaseStudies = () => import("./components/CaseStudies/CaseStudies.tsx");
const loadSkills = () => import("./components/Skills.tsx");
const loadProcessLibrary = () =>
  import("./components/ProcessLibrary/ProcessLibrary.tsx");
const loadJournal = () => import("./components/Journal/Journal.tsx");
const loadFaq = () => import("./components/Faq/Faq.tsx");

export const LAZY_SECTION_IDS = [
  "work",
  "skills",
  "processes",
  "journal",
  "faq",
] as const;

const SECTION_LOADERS: {
  readonly [sectionId: string]: (() => Promise<unknown>) | undefined;
} = {
  work: loadCaseStudies,
  skills: loadSkills,
  processes: loadProcessLibrary,
  journal: loadJournal,
  faq: loadFaq,
};

const preloadedSections = new Set<string>();

export function preloadSectionChunk(
  sectionId: string,
): Promise<unknown> | null {
  if (preloadedSections.has(sectionId) || isConnectionConstrained()) {
    return null;
  }
  const loader = SECTION_LOADERS[sectionId];
  if (!loader) return null;
  preloadedSections.add(sectionId);
  return loader().catch(() => {
    preloadedSections.delete(sectionId);
  });
}

export const CaseStudies = lazy(loadCaseStudies);
export const Skills = lazy(loadSkills);
export const ProcessLibrary = lazy(loadProcessLibrary);
export const Journal = lazy(loadJournal);
export const Faq = lazy(loadFaq);
export const loadPdfViewerModal = () =>
  import("./components/PdfViewerModal/PdfViewerModal.tsx");
export const PdfViewerModal = lazy(loadPdfViewerModal);
export const loadBpmnOverlay = () =>
  import("./components/Bpmn/BpmnOverlay.tsx");
export const BpmnOverlay = lazy(loadBpmnOverlay);
export const TulipsOverlay = lazy(
  () => import("./easterEgg/TulipsOverlay.tsx"),
);

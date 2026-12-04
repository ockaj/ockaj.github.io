import { useEffect } from "react";
import { useAppStore } from "../store/useAppStore";

const TILE =
  '<rect x="0.75" y="0.75" width="30.5" height="30.5" rx="8.5" fill="#101018" stroke="#9b9cf2" stroke-opacity="0.45" stroke-width="1.5"/>';

const BPMN_SHAPES = {
  start:
    '<circle cx="16" cy="16" r="8.5" fill="#a5a6ff" fill-opacity="0.24" stroke="#a5a6ff" stroke-width="3.2"/>',
  task: '<rect x="6.5" y="9" width="19" height="14" rx="3.5" fill="#a5a6ff" fill-opacity="0.24" stroke="#a5a6ff" stroke-width="3.2"/>',
  gateway:
    '<path d="M14.5 6.2L6.2 14.5a2.1 2.1 0 0 0 0 3l8.3 8.3a2.1 2.1 0 0 0 3 0l8.3-8.3a2.1 2.1 0 0 0 0-3l-8.3-8.3a2.1 2.1 0 0 0-3 0Z" fill="#a5a6ff" fill-opacity="0.24" stroke="#a5a6ff" stroke-width="3.2"/>',
  subprocess:
    '<rect x="6.5" y="9" width="19" height="14" rx="3.5" fill="#a5a6ff" fill-opacity="0.24" stroke="#a5a6ff" stroke-width="3.2"/><path d="M16 13v6M13 16h6" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round"/>',
  message:
    '<circle cx="16" cy="16" r="9.2" fill="#a5a6ff" fill-opacity="0.24" stroke="#a5a6ff" stroke-width="2.6"/><circle cx="16" cy="16" r="5" stroke="#ffffff" stroke-width="2.2"/>',
  end: '<circle cx="16" cy="16" r="8.2" fill="#a5a6ff" fill-opacity="0.28" stroke="#ffffff" stroke-width="4.2"/>',
} as const;

type BpmnShapeKey = keyof typeof BPMN_SHAPES;

function buildFaviconDataUri(shape: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">${TILE}${shape}</svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const FAVICON_BY_SHAPE: { readonly [K in BpmnShapeKey]: string } = {
  start: buildFaviconDataUri(BPMN_SHAPES.start),
  task: buildFaviconDataUri(BPMN_SHAPES.task),
  gateway: buildFaviconDataUri(BPMN_SHAPES.gateway),
  subprocess: buildFaviconDataUri(BPMN_SHAPES.subprocess),
  message: buildFaviconDataUri(BPMN_SHAPES.message),
  end: buildFaviconDataUri(BPMN_SHAPES.end),
};

const SECTION_TO_SHAPE: { readonly [section: string]: BpmnShapeKey } = {
  home: "start",
  work: "task",
  skills: "gateway",
  processes: "subprocess",
  journal: "message",
  faq: "task",
  contact: "end",
};

export function useDynamicFavicon(): void {
  const activeSection = useAppStore((state) => state.activeSection);

  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>(
      'link[rel="icon"][type="image/svg+xml"]',
    );
    if (!link) return;

    const shapeKey = SECTION_TO_SHAPE[activeSection] ?? "start";
    const nextHref = FAVICON_BY_SHAPE[shapeKey];
    if (link.getAttribute("href") !== nextHref) {
      link.setAttribute("href", nextHref);
    }
  }, [activeSection]);
}

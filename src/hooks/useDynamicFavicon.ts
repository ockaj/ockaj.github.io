import { useEffect } from "react";
import { useAppStore } from "../store/useAppStore";

const TILE =
  '<rect x="0.75" y="0.75" width="30.5" height="30.5" rx="8.5" fill="#101018" stroke="#9b9cf2" stroke-opacity="0.4" stroke-width="1.5"/>';

const BPMN_GLYPHS = {
  start:
    '<circle cx="10" cy="10" r="7.5" fill="#9b9cf2" fill-opacity="0.18" stroke="#9b9cf2" stroke-width="1.6"/>',
  task: '<rect x="2.25" y="4" width="15.5" height="12" rx="2.25" fill="#9b9cf2" fill-opacity="0.18" stroke="#9b9cf2" stroke-width="1.6"/>',
  gateway:
    '<path d="M9.1 2.65L2.65 9.1A1.25 1.25 0 0 0 2.65 10.9L9.1 17.35A1.25 1.25 0 0 0 10.9 17.35L17.35 10.9A1.25 1.25 0 0 0 17.35 9.1L10.9 2.65A1.25 1.25 0 0 0 9.1 2.65Z" fill="#9b9cf2" fill-opacity="0.18" stroke="#9b9cf2" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10" cy="10" r="3" stroke="#9b9cf2" stroke-width="1.6"/>',
  subprocess:
    '<rect x="2.25" y="3.5" width="15.5" height="12.5" rx="2.25" fill="#9b9cf2" fill-opacity="0.18" stroke="#9b9cf2" stroke-width="1.6"/><path d="M10 9.75V13.75M8 11.75H12" stroke="#9b9cf2" stroke-width="1.5" stroke-linecap="round"/>',
  message:
    '<circle cx="10" cy="10" r="8" fill="#9b9cf2" fill-opacity="0.18" stroke="#9b9cf2" stroke-width="1.5"/><path d="M5.75 7.5H14.25V12.5H5.75Z" stroke="#9b9cf2" stroke-width="1.35" stroke-linejoin="round"/><path d="M6.2 7.9L10 10.6L13.8 7.9" stroke="#9b9cf2" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>',
  userTask:
    '<rect x="2.25" y="4" width="15.5" height="12" rx="2.25" fill="#9b9cf2" fill-opacity="0.18" stroke="#9b9cf2" stroke-width="1.6"/><circle cx="10" cy="8.2" r="1.65" fill="#9b9cf2"/><path d="M6.8 13.1C6.8 11.45 8.2 10.6 10 10.6C11.8 10.6 13.2 11.45 13.2 13.1" stroke="#9b9cf2" stroke-width="1.55" stroke-linecap="round"/>',
  end: '<circle cx="10" cy="10" r="7" fill="#9b9cf2" fill-opacity="0.18" stroke="#9b9cf2" stroke-width="2.6"/>',
} as const;

type BpmnGlyphKey = keyof typeof BPMN_GLYPHS;

function buildFaviconDataUri(glyph: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" fill="none">${TILE}<g transform="translate(3.5 3.5) scale(1.25)">${glyph}</g></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const FAVICON_BY_GLYPH: { readonly [K in BpmnGlyphKey]: string } = {
  start: buildFaviconDataUri(BPMN_GLYPHS.start),
  task: buildFaviconDataUri(BPMN_GLYPHS.task),
  gateway: buildFaviconDataUri(BPMN_GLYPHS.gateway),
  subprocess: buildFaviconDataUri(BPMN_GLYPHS.subprocess),
  message: buildFaviconDataUri(BPMN_GLYPHS.message),
  userTask: buildFaviconDataUri(BPMN_GLYPHS.userTask),
  end: buildFaviconDataUri(BPMN_GLYPHS.end),
};

const SECTION_TO_GLYPH: { readonly [section: string]: BpmnGlyphKey } = {
  home: "start",
  work: "task",
  skills: "gateway",
  processes: "subprocess",
  journal: "message",
  faq: "userTask",
  contact: "end",
};

export function useDynamicFavicon(): void {
  const activeSection = useAppStore((state) => state.activeSection);

  useEffect(() => {
    const link = document.querySelector<HTMLLinkElement>(
      'link[rel="icon"][type="image/svg+xml"]',
    );
    if (!link) return;

    const glyphKey = SECTION_TO_GLYPH[activeSection] ?? "start";
    const nextHref = FAVICON_BY_GLYPH[glyphKey];
    if (link.getAttribute("href") !== nextHref) {
      link.setAttribute("href", nextHref);
    }
  }, [activeSection]);
}

import { useEffect } from "react";
import { useAppStore } from "../store/useAppStore";
import type { SectionId } from "../constants/sections";

const THEME_STYLE =
  "<style>:root{color:#4f46e5}@media(prefers-color-scheme:dark){:root{color:#9b9cf2}}</style>";

const BPMN_GLYPHS = {
  start:
    '<circle cx="10" cy="10" r="8" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.6"/>',
  task: '<rect x="1.75" y="3.5" width="16.5" height="13" rx="2.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.6"/>',
  gateway:
    '<path d="M9.05 2.05L2.05 9.05A1.35 1.35 0 0 0 2.05 10.95L9.05 17.95A1.35 1.35 0 0 0 10.95 17.95L17.95 10.95A1.35 1.35 0 0 0 17.95 9.05L10.95 2.05A1.35 1.35 0 0 0 9.05 2.05Z" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="10" cy="10" r="3.1" stroke="currentColor" stroke-width="1.5"/>',
  subprocess:
    '<rect x="1.75" y="3.25" width="16.5" height="13.5" rx="2.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.6"/><path d="M10 10V14.25M7.875 12.125H12.125" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"/>',
  message:
    '<circle cx="10" cy="10" r="8.25" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.5"/><path d="M5.5 7.35H14.5V12.65H5.5Z" stroke="currentColor" stroke-width="1.35" stroke-linejoin="round"/><path d="M6 7.8L10 10.7L14 7.8" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"/>',
  userTask:
    '<rect x="1.75" y="3.5" width="16.5" height="13" rx="2.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="1.6"/><circle cx="10" cy="8.1" r="1.75" fill="currentColor"/><path d="M6.6 13.3C6.6 11.55 8.1 10.65 10 10.65C11.9 10.65 13.4 11.55 13.4 13.3" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
  end: '<circle cx="10" cy="10" r="7.5" fill="currentColor" fill-opacity="0.18" stroke="currentColor" stroke-width="2.8"/>',
} as const;

type BpmnGlyphKey = keyof typeof BPMN_GLYPHS;

function buildFaviconDataUri(glyph: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="none">${THEME_STYLE}${glyph}</svg>`;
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

const SECTION_TO_GLYPH: { readonly [K in SectionId]: BpmnGlyphKey } = {
  home: "start",
  work: "task",
  skills: "gateway",
  processes: "subprocess",
  journal: "message",
  faq: "userTask",
  contact: "end",
};

function applyFaviconForSection(activeSection: string): void {
  const link = document.querySelector<HTMLLinkElement>(
    'link[rel="icon"][type="image/svg+xml"]',
  );
  if (!link) return;

  const glyphKey = SECTION_TO_GLYPH[activeSection as SectionId] ?? "start";
  const nextHref = FAVICON_BY_GLYPH[glyphKey];
  if (link.getAttribute("href") !== nextHref) {
    link.setAttribute("href", nextHref);
  }
}

export function useDynamicFavicon(): void {
  useEffect(() => {
    applyFaviconForSection(useAppStore.getState().activeSection);

    return useAppStore.subscribe((state, prevState) => {
      if (state.activeSection !== prevState.activeSection) {
        applyFaviconForSection(state.activeSection);
      }
    });
  }, []);
}

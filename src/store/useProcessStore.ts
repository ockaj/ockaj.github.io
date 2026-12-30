import { create } from "zustand";
import {
  PROCESS_TOPICS,
  resolveProcessModalTarget,
  type ProcessItem,
  type ProcessTopic,
  type ProcessViewMode,
} from "../data/processItems";
import { normalizeHash } from "../utils/sectionResolution";

const PROCESS_TOPIC_MAP = new Map<number, ProcessTopic>(
  PROCESS_TOPICS.map((topic) => [topic.id, topic]),
);

const PROCESS_TOPIC_INDEX_MAP = new Map<number, number>(
  PROCESS_TOPICS.map((topic, index) => [topic.id, index]),
);

export type ProcessTopicModalInput =
  string | ProcessItem | number | null | undefined;

type ProcessViewModesMap = {
  readonly [topicId: number]: ProcessViewMode | undefined;
};

export interface ProcessState {
  activeTopicId: number;
  lastScrollBehavior: "smooth" | "instant";
  viewModes: ProcessViewModesMap;

  // Actions
  selectTopic: (id: number, options?: { instant?: boolean }) => void;
  selectPreviousTopic: () => void;
  selectNextTopic: () => void;
  setViewMode: (topicId: number, mode: ProcessViewMode) => void;
  syncModal: (target: ProcessTopicModalInput) => void;
}

/**
 * Resolves modal inputs (hash strings, items, or topic numbers) into a topicId and optional view mode.
 * Robustly normalizes URL hash prefixes (e.g. "#lightbox-4" -> "lightbox-4").
 */
export function resolveModalInput(input: ProcessTopicModalInput): {
  topicId: number;
  mode?: ProcessViewMode;
} | null {
  if (input === null || input === undefined) return null;

  if (typeof input === "number") {
    return PROCESS_TOPIC_MAP.has(input) ? { topicId: input } : null;
  }

  if (typeof input === "string") {
    const cleanHash = normalizeHash(input);
    const item = resolveProcessModalTarget(cleanHash);
    if (!item || !PROCESS_TOPIC_MAP.has(item.topicId)) return null;
    return { topicId: item.topicId, mode: item.mode };
  }

  if (typeof input === "object" && "topicId" in input && "mode" in input) {
    if (!PROCESS_TOPIC_MAP.has(input.topicId)) return null;
    return { topicId: input.topicId, mode: input.mode };
  }

  return null;
}

const getInitialTopicIdAndModes = (): {
  topicId: number;
  viewModes: ProcessViewModesMap;
} => {
  const fallbackTopicId = PROCESS_TOPICS[0]?.id ?? 1;
  if (typeof window === "undefined") {
    return { topicId: fallbackTopicId, viewModes: {} };
  }
  try {
    const resolved = resolveModalInput(window.location.hash);
    if (resolved) {
      return {
        topicId: resolved.topicId,
        viewModes:
          resolved.mode !== undefined
            ? { [resolved.topicId]: resolved.mode }
            : {},
      };
    }
  } catch {
    // Ignore private browsing or window access restrictions
  }
  return { topicId: fallbackTopicId, viewModes: {} };
};

const initial = getInitialTopicIdAndModes();

export const useProcessStore = create<ProcessState>((set) => ({
  activeTopicId: initial.topicId,
  lastScrollBehavior: "smooth",
  viewModes: initial.viewModes,

  selectTopic: (id: number, options?: { instant?: boolean }) =>
    set((state) => {
      if (!PROCESS_TOPIC_MAP.has(id) || state.activeTopicId === id) {
        return state;
      }
      return {
        activeTopicId: id,
        lastScrollBehavior: options?.instant ? "instant" : "smooth",
      };
    }),

  selectPreviousTopic: () =>
    set((state) => {
      const currentIndex = PROCESS_TOPIC_INDEX_MAP.get(state.activeTopicId);
      if (currentIndex === undefined || currentIndex <= 0) return state;

      const prevTopic = PROCESS_TOPICS[currentIndex - 1];
      return { activeTopicId: prevTopic.id, lastScrollBehavior: "smooth" };
    }),

  selectNextTopic: () =>
    set((state) => {
      const currentIndex = PROCESS_TOPIC_INDEX_MAP.get(state.activeTopicId);
      if (
        currentIndex === undefined ||
        currentIndex >= PROCESS_TOPICS.length - 1
      ) {
        return state;
      }

      const nextTopic = PROCESS_TOPICS[currentIndex + 1];
      return { activeTopicId: nextTopic.id, lastScrollBehavior: "smooth" };
    }),

  setViewMode: (topicId: number, mode: ProcessViewMode) =>
    set((state) => {
      if (!PROCESS_TOPIC_MAP.has(topicId)) return state;
      const currentMode = state.viewModes[topicId] ?? "source";
      if (currentMode === mode) {
        return state;
      }
      return {
        viewModes: { ...state.viewModes, [topicId]: mode },
      };
    }),

  syncModal: (target: ProcessTopicModalInput) =>
    set((state) => {
      const resolved = resolveModalInput(target);
      if (!resolved) return state;

      if (!PROCESS_TOPIC_MAP.has(resolved.topicId)) return state;

      let nextTopicId = state.activeTopicId;
      let nextScrollBehavior = state.lastScrollBehavior;
      let nextViewModes = state.viewModes;
      let changed = false;

      if (state.activeTopicId !== resolved.topicId) {
        nextTopicId = resolved.topicId;
        nextScrollBehavior = "smooth";
        changed = true;
      }

      const currentMode = state.viewModes[resolved.topicId] ?? "source";
      if (resolved.mode !== undefined && currentMode !== resolved.mode) {
        nextViewModes = {
          ...state.viewModes,
          [resolved.topicId]: resolved.mode,
        };
        changed = true;
      }

      return changed
        ? {
            activeTopicId: nextTopicId,
            lastScrollBehavior: nextScrollBehavior,
            viewModes: nextViewModes,
          }
        : state;
    }),
}));

export function getProcessTopicIndex(topicId: number): number {
  return PROCESS_TOPIC_INDEX_MAP.get(topicId) ?? 0;
}

// Derived Selectors (Referentially Stable & Equality Optimized)
export const selectActiveTopic = (state: ProcessState): ProcessTopic =>
  PROCESS_TOPIC_MAP.get(state.activeTopicId) ?? PROCESS_TOPICS[0];

export const selectActiveIndex = (state: ProcessState): number =>
  PROCESS_TOPIC_INDEX_MAP.get(state.activeTopicId) ?? 0;

export const selectActiveViewMode = (state: ProcessState): ProcessViewMode =>
  state.viewModes[state.activeTopicId] ?? "source";

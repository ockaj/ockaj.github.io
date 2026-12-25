import { create } from "zustand";
import type { SectionId } from "../constants/sections";
import { isBoneyardBuild } from "../utils/boneyard";
import { isReducedMotionPreferred } from "../hooks/useMediaQuery";
import {
  resolveSectionFromHash,
  isValidModalHash,
  isTransientModalHash,
  normalizeHash,
} from "../utils/sectionResolution";

export interface AppState {
  isLoading: boolean;
  hasCvMounted: boolean;
  activeSection: SectionId;
  activeModal: string | null;
  completeLoading: () => void;
  mountCv: () => void;
  openModal: (id: string) => void;
  closeModal: () => void;
  setActiveSection: (section: SectionId) => void;
}

export const selectIsAnyModalOpen = (state: AppState): boolean =>
  state.activeModal !== null;

const getInitialLoading = (): boolean => {
  if (
    isBoneyardBuild() ||
    isReducedMotionPreferred() ||
    typeof window === "undefined"
  ) {
    return false;
  }
  try {
    return !window.localStorage.getItem("portfolio_loaded");
  } catch {
    return true;
  }
};

const getInitialActiveSection = (): SectionId => {
  if (typeof window === "undefined") {
    return "home";
  }
  try {
    return resolveSectionFromHash(window.location.hash);
  } catch {
    return "home";
  }
};

const getInitialActiveModal = (): string | null => {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    const raw = window.location.hash;
    if (!raw || !isValidModalHash(raw) || isTransientModalHash(raw)) {
      return null;
    }
    return normalizeHash(raw);
  } catch {
    return null;
  }
};

const initialModal = getInitialActiveModal();

export const useAppStore = create<AppState>((set) => ({
  isLoading: getInitialLoading(),
  hasCvMounted: initialModal === "cv",
  activeSection: getInitialActiveSection(),
  activeModal: initialModal,
  completeLoading: () => {
    try {
      if (typeof window !== "undefined") {
        window.localStorage.setItem("portfolio_loaded", "true");
      }
    } catch {
      // Ignore errors (e.g. private browsing restrictions)
    }
    set({ isLoading: false });
  },
  mountCv: () =>
    set((state) => (state.hasCvMounted ? state : { hasCvMounted: true })),
  openModal: (id: string) =>
    set((state) => {
      const nextHasCvMounted = id === "cv" ? true : state.hasCvMounted;
      if (state.activeModal === id && state.hasCvMounted === nextHasCvMounted) {
        return state;
      }
      return {
        activeModal: id,
        hasCvMounted: nextHasCvMounted,
      };
    }),
  closeModal: () =>
    set((state) =>
      state.activeModal === null ? state : { activeModal: null },
    ),
  setActiveSection: (section: SectionId) =>
    set((state) =>
      state.activeSection === section ? state : { activeSection: section },
    ),
}));

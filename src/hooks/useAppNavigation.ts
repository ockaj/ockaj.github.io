import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  startTransition,
} from "react";
import { useAppStore, selectIsAnyModalOpen } from "../store/useAppStore";
import {
  SECTION_IDS,
  SECTION_INDEX_BY_ID,
  isSectionId,
  type SectionId,
} from "../constants/sections";
import {
  resolveSectionFromHash,
  isValidModalHash,
  isTransientModalHash,
  normalizeHash,
  safeDecodeFragment,
  findIndicatedElement,
} from "../utils/sectionResolution";
import { isMobileViewport, isReducedMotionPreferred } from "./useMediaQuery";
const LAST_SECTION = SECTION_IDS.at(-1);

let isClosingOverlayViaPopstate = false;
let popstateFlagTimerId: ReturnType<typeof setTimeout> | null = null;

function markPopstateOverlayClose(): void {
  isClosingOverlayViaPopstate = true;
  if (popstateFlagTimerId !== null) {
    clearTimeout(popstateFlagTimerId);
  }
  // Clear on the next macrotask so the queued hashchange task sees the flag
  // (per HTML §7.4.6.4, popstate fires before hashchange is queued).
  popstateFlagTimerId = setTimeout(() => {
    isClosingOverlayViaPopstate = false;
    popstateFlagTimerId = null;
  }, 0);
}

function consumePopstateOverlayClose(): boolean {
  if (!isClosingOverlayViaPopstate) return false;
  isClosingOverlayViaPopstate = false;
  if (popstateFlagTimerId !== null) {
    clearTimeout(popstateFlagTimerId);
    popstateFlagTimerId = null;
  }
  return true;
}

function resolveSection(target: string): SectionId | null {
  const clean = normalizeHash(target);
  return isSectionId(clean) ? clean : null;
}

let isNavigating = false;
let scrollEndCleanup: (() => void) | null = null;
let navigationTimeoutId: ReturnType<typeof setTimeout> | null = null;

function setNavigationLock(
  duration = 1000,
  behavior: ScrollBehavior = "smooth",
): void {
  isNavigating = true;

  if (scrollEndCleanup) {
    scrollEndCleanup();
    scrollEndCleanup = null;
  }
  if (navigationTimeoutId !== null) {
    clearTimeout(navigationTimeoutId);
    navigationTimeoutId = null;
  }

  const unlock = () => {
    isNavigating = false;
    if (scrollEndCleanup) {
      scrollEndCleanup();
      scrollEndCleanup = null;
    }
    if (navigationTimeoutId !== null) {
      clearTimeout(navigationTimeoutId);
      navigationTimeoutId = null;
    }
  };

  if (typeof window !== "undefined") {
    const onScrollEnd = () => {
      unlock();
    };

    if (behavior === "smooth") {
      window.addEventListener("scrollend", onScrollEnd, {
        once: true,
        passive: true,
      });
    }
    window.addEventListener("wheel", unlock, { once: true, passive: true });
    window.addEventListener("touchstart", unlock, {
      once: true,
      passive: true,
    });

    scrollEndCleanup = () => {
      if (behavior === "smooth") {
        window.removeEventListener("scrollend", onScrollEnd);
      }
      window.removeEventListener("wheel", unlock);
      window.removeEventListener("touchstart", unlock);
    };
    navigationTimeoutId = setTimeout(unlock, duration);
  }
}

export function safeReplaceState(url: string, state?: unknown): boolean {
  if (typeof window === "undefined" || !window.history?.replaceState)
    return false;
  try {
    const historyState: unknown =
      state !== undefined ? state : (window.history.state ?? null);
    window.history.replaceState(historyState, "", url);
    return true;
  } catch {
    // Defensively catch WebKit SecurityError DOM Exception 18 if quota is saturated
    return false;
  }
}

export function safePushState(url: string, state?: unknown): boolean {
  if (typeof window === "undefined" || !window.history?.pushState) return false;
  try {
    const historyState: unknown =
      state !== undefined ? state : (window.history.state ?? null);
    window.history.pushState(historyState, "", url);
    return true;
  } catch {
    // Defensively catch WebKit SecurityError DOM Exception 18 if quota is saturated
    return false;
  }
}

export interface NavigateToOptions {
  behavior?: ScrollBehavior;
  replace?: boolean;
}

export function navigateTo(target: string, options?: NavigateToOptions): void {
  if (typeof window === "undefined") return;

  const sectionId = resolveSection(target);
  if (!sectionId) return;

  useAppStore.getState().setActiveSection(sectionId);

  const isReduced = isReducedMotionPreferred();
  const scrollBehavior =
    options?.behavior ?? (isReduced ? "instant" : "smooth");

  setNavigationLock(1000, scrollBehavior);

  document
    .getElementById(sectionId)
    ?.scrollIntoView({ behavior: scrollBehavior });

  const newHash = `#${sectionId}`;
  if (window.location.hash !== newHash) {
    if (options?.replace) {
      safeReplaceState(newHash);
    } else {
      safePushState(newHash);
    }
  }
}

/**
 * Scroll to document top.
 */
function handleTopNavigation(behavior: ScrollBehavior): void {
  startTransition(() => {
    useAppStore.getState().closeModal();
    useAppStore.getState().setActiveSection("home");
  });
  if (typeof window !== "undefined") {
    window.scrollTo({ top: 0, behavior });
    if (
      behavior === "instant" &&
      typeof requestAnimationFrame !== "undefined"
    ) {
      requestAnimationFrame(() => {
        window.scrollTo({ top: 0, behavior: "instant" });
      });
    }
  }
}

/**
 * Navigate to target section.
 */
function handleSectionNavigation(
  sectionId: string,
  behavior: ScrollBehavior,
): void {
  startTransition(() => {
    useAppStore.getState().closeModal();
  });
  navigateTo(sectionId, { behavior, replace: true });
  const targetElement = findIndicatedElement(sectionId);
  if (!targetElement) return;

  if (behavior === "instant" && typeof requestAnimationFrame !== "undefined") {
    requestAnimationFrame(() => {
      targetElement.scrollIntoView({ behavior: "instant" });
    });
  }
}

/**
 * Align viewport to parent section of an active modal.
 */
function alignParentSection(clean: string, behavior: ScrollBehavior): void {
  const parentSection = resolveSectionFromHash(clean);
  if (!parentSection || parentSection === "home") return;

  startTransition(() => {
    useAppStore.getState().setActiveSection(parentSection);
  });

  const alignScroll = () => {
    const element = document.getElementById(parentSection);
    if (element) {
      element.scrollIntoView({ behavior });
    }
  };
  alignScroll();
  if (behavior === "instant" && typeof requestAnimationFrame !== "undefined") {
    requestAnimationFrame(alignScroll);
  }
}

/**
 * Handle modal fragments and route changes.
 */
function handleModalNavigation(
  clean: string,
  isMobile: boolean,
  behavior: ScrollBehavior,
): boolean {
  if (isTransientModalHash(clean)) {
    startTransition(() => {
      useAppStore.getState().closeModal();
    });
    safeReplaceState("#home");
    return true;
  }

  if (clean === "bpmn") {
    if (isMobile) {
      startTransition(() => {
        useAppStore.getState().closeModal();
      });
      safeReplaceState("#home");
      return true;
    }
    startTransition(() => {
      useAppStore.getState().openModal("bpmn");
    });
    return true;
  }

  if (isValidModalHash(clean)) {
    startTransition(() => {
      useAppStore.getState().openModal(clean);
    });
    alignParentSection(clean, behavior);
    return true;
  }

  return false;
}

/**
 * Resolve target fragment and apply navigation actions.
 */
export function applyHashNavigation(
  hash: string,
  isMobile: boolean,
  behavior: ScrollBehavior = "smooth",
): void {
  const clean = normalizeHash(hash);
  if (!clean) {
    startTransition(() => {
      useAppStore.getState().closeModal();
    });
    return;
  }

  const isReduced = isReducedMotionPreferred();
  const effectiveBehavior = isReduced ? "instant" : behavior;

  if (clean === "top") {
    handleTopNavigation(effectiveBehavior);
    return;
  }

  const resolvedSection = resolveSection(clean);
  if (resolvedSection) {
    handleSectionNavigation(resolvedSection, effectiveBehavior);
    return;
  }

  if (handleModalNavigation(clean, isMobile, effectiveBehavior)) {
    return;
  }

  const rawDecoded = safeDecodeFragment(hash)
    .split("?")[0]
    .split("&")[0]
    .trim();
  const indicatedElement =
    findIndicatedElement(rawDecoded) || findIndicatedElement(clean);
  if (indicatedElement) {
    startTransition(() => {
      useAppStore.getState().closeModal();
    });
    indicatedElement.scrollIntoView({ behavior: effectiveBehavior });
    if (
      effectiveBehavior === "instant" &&
      typeof requestAnimationFrame !== "undefined"
    ) {
      requestAnimationFrame(() => {
        indicatedElement.scrollIntoView({ behavior: "instant" });
      });
    }
    return;
  }

  startTransition(() => {
    useAppStore.getState().closeModal();
  });
  safeReplaceState("#home");
}

function checkIsAtDocumentBottom(
  scrollY: number,
  innerHeight: number,
  scrollHeight: number,
  tolerance = 4,
): boolean {
  return Math.ceil(scrollY + innerHeight) >= scrollHeight - tolerance;
}

function isViewportAtBottom(): boolean {
  return (
    typeof window !== "undefined" &&
    checkIsAtDocumentBottom(
      window.scrollY,
      window.innerHeight,
      document.documentElement.scrollHeight,
    )
  );
}

export function commitScrollSpyHash(
  pendingHash: string | null,
  isNavigatingFlag: boolean,
): boolean {
  if (isNavigatingFlag || !pendingHash) return false;

  const currentHash = typeof window !== "undefined" ? window.location.hash : "";
  const isModalActive =
    isValidModalHash(currentHash) ||
    selectIsAnyModalOpen(useAppStore.getState());

  if (
    typeof window !== "undefined" &&
    currentHash !== pendingHash &&
    !isModalActive
  ) {
    return safeReplaceState(pendingHash);
  }

  return false;
}

const SCROLLSPY_HASH_THROTTLE_MS = 250;

/**
 * Flush pending scrollspy URL hash before page reload, close, or backgrounding.
 * Uses pagehide and visibilitychange (not unload/beforeunload) to preserve bfcache.
 */
export function setupScrollSpyFlushListeners(onFlush: () => void): () => void {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return () => {};
  }

  const handlePageHide = () => {
    onFlush();
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === "hidden") {
      onFlush();
    }
  };

  window.addEventListener("pagehide", handlePageHide);
  document.addEventListener("visibilitychange", handleVisibilityChange);

  return () => {
    window.removeEventListener("pagehide", handlePageHide);
    document.removeEventListener("visibilitychange", handleVisibilityChange);
  };
}

function useScrollSpy(isLoading: boolean) {
  const pendingHashRef = useRef<string | null>(null);

  useEffect(() => {
    if (isLoading) return;

    let visibleMask = 0;
    const bottomSentinel = document.getElementById("footer-bottom-sentinel");
    let isAtBottom = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let throttleTimer: ReturnType<typeof setTimeout> | undefined;
    let lastHashCommitAt = 0;
    const supportsScrollEnd = "onscrollend" in window;

    const checkAtBottom = () =>
      bottomSentinel ? isAtBottom : isViewportAtBottom();

    const commitPendingHash = () => {
      if (isNavigating) {
        pendingHashRef.current = null;
        return;
      }

      if (LAST_SECTION && checkAtBottom()) {
        if (useAppStore.getState().activeSection !== LAST_SECTION) {
          useAppStore.getState().setActiveSection(LAST_SECTION);
        }
        pendingHashRef.current = `#${LAST_SECTION}`;
      }

      if (commitScrollSpyHash(pendingHashRef.current, isNavigating)) {
        lastHashCommitAt = Date.now();
      }
      pendingHashRef.current = null;
    };

    const scheduleThrottledCommit = () => {
      const pending = pendingHashRef.current;
      if (!pending || pending === window.location.hash) {
        clearTimeout(throttleTimer);
        throttleTimer = undefined;
        return;
      }

      const elapsed = Date.now() - lastHashCommitAt;
      if (elapsed >= SCROLLSPY_HASH_THROTTLE_MS) {
        clearTimeout(throttleTimer);
        throttleTimer = undefined;
        commitPendingHash();
        return;
      }

      if (throttleTimer === undefined) {
        throttleTimer = setTimeout(() => {
          throttleTimer = undefined;
          commitPendingHash();
        }, SCROLLSPY_HASH_THROTTLE_MS - elapsed);
      }
    };

    const handleScrollSettle = () => {
      clearTimeout(timer);
      timer = undefined;
      clearTimeout(throttleTimer);
      throttleTimer = undefined;
      commitPendingHash();
    };

    const handleScroll = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        handleScrollSettle();
      }, 150);
    };

    if (supportsScrollEnd) {
      window.addEventListener("scrollend", handleScrollSettle, {
        passive: true,
      });
    } else {
      window.addEventListener("scroll", handleScroll, { passive: true });
    }

    const cleanupFlushListeners =
      setupScrollSpyFlushListeners(handleScrollSettle);

    const syncActiveSection = () => {
      if (isNavigating) return;

      const intersectedId =
        visibleMask === 0
          ? undefined
          : SECTION_IDS[31 - Math.clz32(visibleMask)];
      const targetId =
        LAST_SECTION && intersectedId !== LAST_SECTION && checkAtBottom()
          ? LAST_SECTION
          : intersectedId;
      if (targetId) {
        if (useAppStore.getState().activeSection !== targetId) {
          useAppStore.getState().setActiveSection(targetId);
        }

        pendingHashRef.current = `#${targetId}`;
        scheduleThrottledCommit();
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const idx = SECTION_INDEX_BY_ID.get(entry.target.id);
          if (idx === undefined) continue;
          if (entry.isIntersecting) {
            visibleMask |= 1 << idx;
          } else {
            visibleMask &= ~(1 << idx);
          }
        }

        syncActiveSection();
      },
      { rootMargin: "-80px 0px -50% 0px" },
    );

    for (const id of SECTION_IDS) {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    }

    const bottomObserver = new IntersectionObserver(
      ([entry]) => {
        const nextAtBottom = Boolean(entry?.isIntersecting);
        if (nextAtBottom !== isAtBottom) {
          isAtBottom = nextAtBottom;
          syncActiveSection();
        }
      },
      { rootMargin: "0px 0px 4px 0px", threshold: 0 },
    );
    if (bottomSentinel) {
      bottomObserver.observe(bottomSentinel);
    }

    return () => {
      clearTimeout(timer);
      clearTimeout(throttleTimer);
      observer.disconnect();
      bottomObserver.disconnect();
      cleanupFlushListeners();
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("scrollend", handleScrollSettle);
    };
  }, [isLoading]);
}

/**
 * Register the passive hashchange listener on the window.
 * Return a function that removes the listener.
 */
export function setupHashNavigationListener(isMobile?: boolean): () => void {
  const onHashChange = () => {
    if (consumePopstateOverlayClose()) {
      const targetSection = resolveSection(window.location.hash);
      if (
        targetSection &&
        targetSection === useAppStore.getState().activeSection
      ) {
        return;
      }
    }
    applyHashNavigation(
      window.location.hash,
      isMobile ?? isMobileViewport(),
      "smooth",
    );
  };

  window.addEventListener("hashchange", onHashChange, { passive: true });

  return () => {
    window.removeEventListener("hashchange", onHashChange);
  };
}

export function useNavigation(isLoading: boolean) {
  useEffect(() => {
    if (isLoading) return;

    applyHashNavigation(window.location.hash, isMobileViewport(), "instant");

    return setupHashNavigationListener();
  }, [isLoading]);

  useScrollSpy(isLoading);

  return { navigateTo };
}

type OverlayCallback = () => void;

/**
 * Synchronize SPA modal visibility with URL hash fragments.
 * Return user to parent section when closed.
 */
export function useOverlay(
  isOpen: boolean,
  onClose: OverlayCallback,
  hashId = "modal",
) {
  const onOverlayClose = useEffectEvent(onClose);
  const previousHashRef = useRef<string | null>(null);
  const activeHashRef = useRef<string | null>(null);
  const isOpenRef = useRef(isOpen);

  useLayoutEffect(() => {
    isOpenRef.current = isOpen;
    return () => {
      isOpenRef.current = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const targetHash = `#${hashId}`;
    const prevActiveHash = activeHashRef.current;

    if (prevActiveHash === null) {
      if (window.location.hash !== targetHash) {
        previousHashRef.current = window.location.hash || "#home";
        safePushState(targetHash);
      }
    } else if (prevActiveHash !== targetHash) {
      if (window.location.hash === prevActiveHash) {
        safeReplaceState(targetHash);
      } else if (window.location.hash !== targetHash) {
        safePushState(targetHash);
      }
    }

    activeHashRef.current = targetHash;

    const handleHashSync = () => {
      const currentTarget = activeHashRef.current;
      if (currentTarget && window.location.hash !== currentTarget) {
        markPopstateOverlayClose();
        onOverlayClose();
      }
    };

    window.addEventListener("popstate", handleHashSync);

    return () => {
      window.removeEventListener("popstate", handleHashSync);
      if (isOpenRef.current) return;

      const lastTarget = activeHashRef.current;
      activeHashRef.current = null;

      if (lastTarget && window.location.hash === lastTarget) {
        const parentSection = resolveSectionFromHash(lastTarget);
        const previousSection = previousHashRef.current
          ? resolveSection(previousHashRef.current)
          : null;
        const fallbackHash = previousSection
          ? `#${previousSection}`
          : `#${parentSection}`;
        safeReplaceState(fallbackHash);
      }
    };
  }, [isOpen, hashId]);
}

export interface ModalController {
  isOpen: boolean;
  open: () => void;
  close: () => void;
}

const URGENT_MODAL_IDS = new Set(["nav"]);

/**
 * Universal hook to control any modal or overlay in the application.
 * Selects derived boolean open state from useAppStore and synchronizes
 * with browser URL hash history and device Back button via useOverlay.
 */
export function useModal(id: string): ModalController {
  const isOpen = useAppStore((state) => state.activeModal === id);
  const urgent = URGENT_MODAL_IDS.has(id);

  const open = () => {
    if (urgent) {
      useAppStore.getState().openModal(id);
    } else {
      startTransition(() => {
        useAppStore.getState().openModal(id);
      });
    }
  };

  const close = () => {
    if (urgent) {
      useAppStore.getState().closeModal();
    } else {
      startTransition(() => {
        useAppStore.getState().closeModal();
      });
    }
  };

  useOverlay(isOpen, close, id);

  return {
    isOpen,
    open,
    close,
  };
}

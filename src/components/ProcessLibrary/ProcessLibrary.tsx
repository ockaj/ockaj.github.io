import { useEffect } from "react";
import {
  PROCESS_TOPICS,
  PROCESS_ITEMS,
  PROCESS_ITEMS_BY_ID,
  getPreferredThumbnailUrl,
  getProcessItem,
  type ProcessViewMode,
} from "../../data/processItems";
import { useEntityModal } from "../../hooks/useEntityModal";
import ProcessLightbox from "../ProcessLightbox/ProcessLightbox";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import { prefetchAssets, prefetchImage } from "../../utils/quicklink";
import { requestIdle, cancelIdle } from "../../utils/idleCallback";
import { isConnectionConstrained } from "../../utils/connection";
import { useIsDesktop } from "../../hooks/useMediaQuery";
import ProcessDesktopCard from "./ProcessDesktopCard";
import ProcessDesktopControls from "./ProcessDesktopControls";
import ProcessMobileCarousel from "./ProcessMobileCarousel";
import ProcessMobileControls from "./ProcessMobileControls";
import { useProcessStore } from "../../store/useProcessStore";

const INITIAL_TOPIC_IMAGES = new Set(
  PROCESS_TOPICS[0]
    ? [PROCESS_TOPICS[0].source.image, PROCESS_TOPICS[0].optimized.image]
    : [],
);

const PREFETCH_TOPIC_URLS: readonly string[] = (() => {
  const urls: string[] = [];
  for (const item of PROCESS_ITEMS) {
    if (!INITIAL_TOPIC_IMAGES.has(item.image)) {
      urls.push(item.image);
    }
  }
  return urls;
})();

function ProcessLibrary() {
  const isDesktop = useIsDesktop();
  const {
    open: openLightbox,
    selected: selectedLightboxItem,
    displayed: displayedLightboxItem,
    drawerProps: lightboxDrawerProps,
  } = useEntityModal("lightbox", PROCESS_ITEMS_BY_ID);

  useEffect(() => {
    if (selectedLightboxItem) {
      useProcessStore.getState().syncModal(selectedLightboxItem);
      const siblingMode: ProcessViewMode =
        selectedLightboxItem.mode === "source" ? "optimized" : "source";
      const siblingItem = getProcessItem(
        selectedLightboxItem.topicId,
        siblingMode,
      );
      if (siblingItem) {
        prefetchImage(siblingItem.image);
      }
    }
  }, [selectedLightboxItem]);

  useEffect(() => {
    if (
      !isDesktop ||
      PREFETCH_TOPIC_URLS.length === 0 ||
      isConnectionConstrained()
    ) {
      return;
    }

    let cancelPrefetch: (() => void) | undefined;
    const handle = requestIdle(
      () => {
        const viewportWidth = window.innerWidth;
        const dpr = window.devicePixelRatio || 1;
        const thumbnailUrls = PREFETCH_TOPIC_URLS.map((svgUrl) =>
          getPreferredThumbnailUrl(svgUrl, viewportWidth, dpr),
        );
        cancelPrefetch = prefetchAssets(thumbnailUrls, {
          concurrency: 2,
        });
      },
      { timeout: 2000 },
    );

    return () => {
      cancelIdle(handle);
      cancelPrefetch?.();
    };
  }, [isDesktop]);

  if (PROCESS_TOPICS.length === 0) {
    return (
      <div className="px-6 md:px-10 lg:px-16">
        <StaticGlass
          as="div"
          roundedClass="rounded-2xl"
          className="flex min-h-60 w-full flex-col items-center justify-center p-8 text-center text-muted sm:min-h-72"
        >
          <p className="text-base font-medium">
            No process models currently available.
          </p>
        </StaticGlass>
      </div>
    );
  }

  const handleLightboxModeChange = (mode: ProcessViewMode) => {
    if (!displayedLightboxItem) return;
    const nextItem = getProcessItem(displayedLightboxItem.topicId, mode);
    if (nextItem && nextItem.id !== displayedLightboxItem.id) {
      openLightbox(nextItem);
    }
  };

  return (
    <>
      <div className="px-6 md:px-10 lg:px-16">
        <div className="relative z-20 grid grid-cols-1 items-stretch gap-5 sm:gap-6 md:gap-8 lg:min-h-160 lg:grid-cols-12 lg:gap-12">
          {isDesktop ? (
            <>
              {/* Left Column: Index Menu Selector */}
              <ProcessDesktopControls />

              {/* Right Column: Process Interactive Card */}
              <ProcessDesktopCard onOpenLightbox={openLightbox} />
            </>
          ) : (
            <>
              {/* Responsive Carousel Viewport */}
              <ProcessMobileCarousel onOpenLightbox={openLightbox} />

              {/* Mobile Topic Selector Dock */}
              <ProcessMobileControls />
            </>
          )}
        </div>
      </div>

      {displayedLightboxItem ? (
        <ProcessLightbox
          item={displayedLightboxItem}
          onViewModeChange={handleLightboxModeChange}
          {...lightboxDrawerProps}
        />
      ) : null}
    </>
  );
}

export default ProcessLibrary;

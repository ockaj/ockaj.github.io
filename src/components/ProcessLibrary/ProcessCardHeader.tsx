import { DraggableTabs, DraggableTab } from "../LiquidGlass/DraggableTabs";
import { cn } from "cn";
import {
  PROCESS_VIEW_MODES,
  type ProcessViewMode,
} from "../../data/processItems";

interface ProcessCardHeaderProps {
  topicId: number;
  title: string;
  viewMode: ProcessViewMode;
  onViewModeChange: (topicId: number, mode: ProcessViewMode) => void;
  isMobile?: boolean;
}

function ProcessCardHeader({
  topicId,
  title,
  viewMode,
  onViewModeChange,
  isMobile = false,
}: Readonly<ProcessCardHeaderProps>) {
  const handleModeChange = (val: string | number) => {
    onViewModeChange(topicId, val as ProcessViewMode);
  };

  const tabClassName = "segmented-tab-item";

  return (
    <div
      data-no-skeleton=""
      className={cn(
        "relative z-10 flex w-full",
        isMobile
          ? "mb-3 flex-col gap-2.5 sm:mb-5 sm:flex-row sm:items-center sm:justify-between"
          : "mb-6 flex-row items-center justify-between gap-4",
      )}
    >
      <h3
        className={cn(
          "font-display tracking-tight text-balance text-text-primary",
          isMobile
            ? "flex min-h-0 items-center text-xl leading-snug sm:min-h-13 sm:text-2xl md:text-3xl"
            : "min-w-0 truncate text-title-card leading-tight",
        )}
      >
        {title}
      </h3>

      <div
        className={cn("shrink-0", isMobile ? "w-full sm:w-auto" : "self-auto")}
      >
        <DraggableTabs
          value={viewMode}
          onChange={handleModeChange}
          layoutId={
            isMobile
              ? `process-view-mode-pill-mobile-${topicId}`
              : `process-view-mode-pill-${topicId}`
          }
          variant="segmented"
          aria-label="Diagram view mode"
          className={cn(
            "segmented-tabs grid-cols-2",
            isMobile ? "grid w-full sm:inline-grid sm:w-auto" : "inline-grid",
          )}
        >
          {PROCESS_VIEW_MODES.map(({ value, label }) => (
            <DraggableTab
              key={value}
              value={value}
              className={tabClassName}
              activeClassName="font-semibold text-text-primary"
            >
              <span>{label}</span>
            </DraggableTab>
          ))}
        </DraggableTabs>
      </div>
    </div>
  );
}

export default ProcessCardHeader;

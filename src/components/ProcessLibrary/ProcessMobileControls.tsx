import { ChevronLeft, ChevronRight } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import { PROCESS_TOPICS } from "../../data/processItems";
import {
  useProcessStore,
  selectActiveIndex,
} from "../../store/useProcessStore";

const handleSelectPreviousTopic = () => {
  useProcessStore.getState().selectPreviousTopic();
};

const handleSelectNextTopic = () => {
  useProcessStore.getState().selectNextTopic();
};

function ProcessMobileControls() {
  const activeIndex = useProcessStore(selectActiveIndex);
  const prevDisabled = PROCESS_TOPICS.length === 0 || activeIndex <= 0;
  const nextDisabled =
    PROCESS_TOPICS.length === 0 || activeIndex >= PROCESS_TOPICS.length - 1;
  const activePosition = activeIndex + 1;
  return (
    <div className="flex w-full items-center justify-center gap-2.5">
      <StaticGlass
        as="div"
        roundedClass="rounded-full"
        className="p-1.5"
        innerClassName="flex items-center gap-1"
      >
        <LiquidGlassButton
          variant="toolbar"
          data-no-skeleton=""
          onClick={handleSelectPreviousTopic}
          disabled={prevDisabled}
          roundedClass="rounded-full"
          className="flex size-11 min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center text-text-primary transition-opacity disabled:pointer-events-none disabled:opacity-30"
          aria-label="Previous process topic"
        >
          <ChevronLeft size={20} />
        </LiquidGlassButton>

        <div
          className="mx-0.5 h-4 w-px rounded-full bg-white/15"
          aria-hidden="true"
        />

        <LiquidGlassButton
          variant="toolbar"
          data-no-skeleton=""
          onClick={handleSelectNextTopic}
          disabled={nextDisabled}
          roundedClass="rounded-full"
          className="flex size-11 min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center text-text-primary transition-opacity disabled:pointer-events-none disabled:opacity-30"
          aria-label="Next process topic"
        >
          <ChevronRight size={20} />
        </LiquidGlassButton>
      </StaticGlass>

      <StaticGlass
        as="div"
        roundedClass="rounded-full"
        className="flex h-14 items-center px-4"
        innerClassName="flex items-center"
      >
        <span
          data-no-skeleton=""
          className="flex items-center gap-1 font-body text-sm leading-none tabular-nums select-none"
        >
          <span className="font-bold text-accent">{activePosition}</span>
          <span className="font-medium text-muted/40">/</span>
          <span className="font-medium text-muted/60">
            {PROCESS_TOPICS.length}
          </span>
        </span>
      </StaticGlass>
    </div>
  );
}

export default ProcessMobileControls;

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
    <div className="flex w-full justify-center">
      <StaticGlass
        as="div"
        roundedClass="rounded-full"
        className="px-2.5 py-2 shadow-lg"
        innerClassName="flex items-center gap-3.5"
      >
        <LiquidGlassButton
          data-no-skeleton=""
          onClick={handleSelectPreviousTopic}
          disabled={prevDisabled}
          roundedClass="rounded-full"
          className="flex size-11 min-h-11 min-w-11 shrink-0 cursor-pointer items-center justify-center text-text-primary transition-opacity disabled:pointer-events-none disabled:opacity-30"
          aria-label="Previous process topic"
        >
          <ChevronLeft size={20} />
        </LiquidGlassButton>

        <span
          data-no-skeleton=""
          className="flex items-center gap-1 px-1.5 font-body text-sm leading-none tabular-nums select-none"
        >
          <span className="font-bold text-accent">
            {String(activePosition).padStart(2, "0")}
          </span>
          <span className="font-medium text-muted/40">/</span>
          <span className="font-medium text-muted/60">
            {String(PROCESS_TOPICS.length).padStart(2, "0")}
          </span>
        </span>

        <LiquidGlassButton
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
    </div>
  );
}

export default ProcessMobileControls;

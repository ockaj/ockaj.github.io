import { ChevronLeft, ChevronRight } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { InteractiveGlass } from "../LiquidGlass/Glass";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import { handleToolbarKeyDown } from "../../utils/toolbarKeyboard";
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
    <div
      role="toolbar"
      aria-label="Process navigation"
      onKeyDown={handleToolbarKeyDown}
      className="flex w-full items-center justify-center gap-2"
    >
      <InteractiveGlass
        as="div"
        role="group"
        aria-label="Previous and next process"
        roundedClass="rounded-full"
        springScale
        className="p-1"
        innerClassName="flex items-center gap-1"
      >
        <LiquidGlassButton
          variant="toolbar"
          data-no-skeleton=""
          onClick={handleSelectPreviousTopic}
          disabled={prevDisabled}
          roundedClass="rounded-full"
          className="toolbar-item-size flex shrink-0 items-center justify-center p-0 text-text-primary"
          aria-label="Previous process topic"
        >
          <ChevronLeft size={20} />
        </LiquidGlassButton>

        <LiquidGlassButton
          variant="toolbar"
          data-no-skeleton=""
          onClick={handleSelectNextTopic}
          disabled={nextDisabled}
          roundedClass="rounded-full"
          className="toolbar-item-size flex shrink-0 items-center justify-center p-0 text-text-primary"
          aria-label="Next process topic"
        >
          <ChevronRight size={20} />
        </LiquidGlassButton>
      </InteractiveGlass>

      <StaticGlass
        as="div"
        roundedClass="rounded-full"
        className="toolbar-h flex items-center px-4"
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

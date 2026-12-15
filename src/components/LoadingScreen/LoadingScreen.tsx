import { useEffect, useState, useRef } from "react";
import { animate, m, useMotionValue, useTransform } from "motion/react";
import {
  useIsMobile,
  usePrefersReducedMotion,
} from "../../hooks/useMediaQuery";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import LoadingBpmnDiagram, { type LoadingNodeId } from "./LoadingBpmnDiagram";
import LoadingMethodologyChecklist from "./LoadingMethodologyChecklist";
import { BPMN_STEPS } from "./loadingData";
import {
  REDUCED_MOTION_TRANSITION,
  SECTION_ANIMATE,
} from "../../utils/motionVariants";

const HEADER_INITIAL_MOTION = { opacity: 0, y: -10 };
const HEADER_INITIAL_REDUCED = { opacity: 0, y: 0 };
const HEADER_TRANSITION = { duration: 0.6 };
const LOADING_EXIT_MOTION = {
  opacity: 0,
  transition: { duration: 0.25, ease: "easeOut" as const },
};
const LOADING_EXIT_REDUCED = {
  opacity: 0,
  transition: REDUCED_MOTION_TRANSITION,
};

interface LoadingScreenProps {
  onComplete: () => void;
}

const NODE_THRESHOLDS: readonly {
  readonly id: LoadingNodeId;
  readonly threshold: number;
}[] = [
  { id: "start", threshold: 5 },
  { id: "task1", threshold: 25 },
  { id: "gateway", threshold: 50 },
  { id: "task2", threshold: 75 },
  { id: "task3", threshold: 75 },
  { id: "mergeGateway", threshold: 90 },
  { id: "end", threshold: 95 },
];

const ALL_LOADING_NODES: ReadonlySet<LoadingNodeId> = new Set<LoadingNodeId>([
  "start",
  "task1",
  "gateway",
  "task2",
  "task3",
  "mergeGateway",
  "end",
]);

function getActiveNodesForProgress(
  current: number,
): ReadonlySet<LoadingNodeId> {
  const set = new Set<LoadingNodeId>();
  for (const node of NODE_THRESHOLDS) {
    if (current >= node.threshold) {
      set.add(node.id);
    }
  }
  return set;
}

interface StepSnapshot {
  idx: number;
  completedMask: number;
  completed: boolean[];
}

function checkStepThresholds(
  current: number,
  prev: StepSnapshot,
): {
  stepsDirty: boolean;
  stepIdx: number;
  completedMask: number;
  completed: boolean[];
} {
  let stepIdx = -1;
  let completedMask = 0;

  for (let i = 0; i < BPMN_STEPS.length; i++) {
    const step = BPMN_STEPS[i];
    if (
      stepIdx === -1 &&
      current >= step.threshold &&
      current < step.completedThreshold
    ) {
      stepIdx = i;
    }
    if (current >= step.completedThreshold) {
      completedMask |= 1 << i;
    }
  }

  const stepsDirty =
    stepIdx !== prev.idx || completedMask !== prev.completedMask;
  const completed = stepsDirty
    ? BPMN_STEPS.map((_, i) => (completedMask & (1 << i)) !== 0)
    : prev.completed;

  return { stepsDirty, stepIdx, completedMask, completed };
}

function StaticLoadingBackground() {
  return (
    <>
      <div className="loading-grid-background pointer-events-none absolute inset-0 opacity-60" />
      <div className="loading-radial-spotlight pointer-events-none absolute inset-0 hidden md:block" />
    </>
  );
}

function LoadingScreen({ onComplete }: Readonly<LoadingScreenProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const isMobile = useIsMobile();
  const initialVal = prefersReducedMotion ? 100 : 0;
  const count = useMotionValue(initialVal);
  const doneRef = useRef(false);

  // Threshold-triggered React states (only re-render when crossed, not every frame)
  const [loadingState, setLoadingState] = useState(() => ({
    activeNodes: getActiveNodesForProgress(initialVal),
    activeStepIdx: -1,
    completedSteps: BPMN_STEPS.map(() => initialVal >= 100),
  }));
  const { activeNodes, activeStepIdx, completedSteps } = loadingState;

  const activeNodeCountRef = useRef(activeNodes.size);

  const handleSkip = () => {
    const wasDone = doneRef.current;
    doneRef.current = true;
    count.stop();
    count.set(100);
    if (!wasDone) {
      setLoadingState({
        activeNodes: ALL_LOADING_NODES,
        activeStepIdx: BPMN_STEPS.length - 1,
        completedSteps: BPMN_STEPS.map(() => true),
      });
      onComplete();
    }
  };

  // Throttle step state to threshold-crossings only (not every RAF frame)
  const lastFloorRef = useRef(-1);
  const lastStepSnapshotRef = useRef<StepSnapshot>({
    idx: -1,
    completedMask: 0,
    completed: BPMN_STEPS.map(() => false),
  });

  useEffect(() => {
    let timeoutId: ReturnType<typeof setTimeout> | undefined;

    if (prefersReducedMotion) {
      count.set(100);
      if (!doneRef.current) {
        doneRef.current = true;
        timeoutId = setTimeout(onComplete, 150);
      }
      return () => {
        if (timeoutId) clearTimeout(timeoutId);
      };
    }

    lastFloorRef.current = -1;
    count.set(0);
    animate(count, 100, {
      duration: 1.8,
      ease: "linear",
      onUpdate: (latest) => {
        if (doneRef.current) return;
        const current = Math.floor(latest);
        if (current === lastFloorRef.current) return;
        lastFloorRef.current = current;

        let nextNodeCount = activeNodeCountRef.current;
        while (
          nextNodeCount < NODE_THRESHOLDS.length &&
          current >= NODE_THRESHOLDS[nextNodeCount].threshold
        ) {
          nextNodeCount++;
        }
        const nodesUpdated = nextNodeCount !== activeNodeCountRef.current;
        const currentActiveNodes = nodesUpdated
          ? getActiveNodesForProgress(current)
          : null;
        if (nodesUpdated) {
          activeNodeCountRef.current = nextNodeCount;
        }

        const { stepsDirty, stepIdx, completedMask, completed } =
          checkStepThresholds(current, lastStepSnapshotRef.current);
        if (stepsDirty) {
          lastStepSnapshotRef.current = {
            idx: stepIdx,
            completedMask,
            completed,
          };
        }

        if (nodesUpdated || stepsDirty) {
          setLoadingState((prev) => ({
            activeNodes: currentActiveNodes ?? prev.activeNodes,
            activeStepIdx: stepsDirty ? stepIdx : prev.activeStepIdx,
            completedSteps: stepsDirty ? completed : prev.completedSteps,
          }));
        }
      },
      onComplete: () => {
        count.set(100);
        if (!doneRef.current) {
          doneRef.current = true;
          timeoutId = setTimeout(onComplete, 100);
        }
      },
    });

    return () => {
      count.stop();
      if (timeoutId) clearTimeout(timeoutId);
    };
  }, [onComplete, prefersReducedMotion, count]);

  const displayText = useTransform(() =>
    String(Math.floor(count.get())).padStart(3, "0"),
  );
  const progressScaleX = useTransform(count, [0, 100], [0, 1]);
  const headerInitial = prefersReducedMotion
    ? HEADER_INITIAL_REDUCED
    : HEADER_INITIAL_MOTION;
  const headerTransition = prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : HEADER_TRANSITION;

  return (
    <m.output
      aria-live="polite"
      aria-busy="true"
      aria-label="Loading portfolio system models"
      className="fixed inset-0 z-9999 flex flex-col justify-between overflow-hidden bg-bg p-6 contain-strict select-none md:p-12"
      initial={{ opacity: 1 }}
      exit={prefersReducedMotion ? LOADING_EXIT_REDUCED : LOADING_EXIT_MOTION}
    >
      {/* Background aesthetics */}
      <StaticLoadingBackground />

      {/* Top Header Row */}
      <div className="relative z-10 flex w-full items-center justify-between">
        <m.div
          className="font-sans text-sm font-semibold text-muted"
          initial={headerInitial}
          animate={SECTION_ANIMATE}
          transition={headerTransition}
        >
          Ondrej Michal Očkaj
        </m.div>
        <m.div
          className="pointer-events-auto z-20"
          initial={headerInitial}
          animate={SECTION_ANIMATE}
          transition={headerTransition}
        >
          <LiquidGlassButton
            onClick={handleSkip}
            roundedClass="rounded-full"
            magnetic
            magneticStrength={0.04}
            className="min-h-11 p-optical-compact-2 text-sm text-muted hover:text-text-primary"
          >
            Skip
          </LiquidGlassButton>
        </m.div>
      </div>

      {/* Center: BPMN Diagram Area */}
      <div className="relative z-10 flex w-full flex-1 items-center justify-center py-6">
        {!isMobile ? (
          <LoadingBpmnDiagram activeNodes={activeNodes} count={count} />
        ) : null}
        {isMobile ? <div className="flex-1" /> : null}
      </div>

      {/* Bottom Layout Row */}
      <div className="relative z-10 grid w-full grid-cols-1 items-end gap-8 md:grid-cols-12">
        <LoadingMethodologyChecklist
          isMobile={isMobile}
          activeStepIdx={activeStepIdx}
          completedSteps={completedSteps}
        />

        {/* Right column: Large tabular counter & progress indicator */}
        <div className="flex flex-col items-start justify-end gap-3 md:col-span-6 md:items-end">
          <div className="flex items-baseline gap-1 select-none">
            <m.span className="inline-block min-w-3ch text-right font-display text-5xl leading-none text-text-primary tabular-nums md:text-7xl">
              {displayText}
            </m.span>
            <span className="font-display text-lg text-muted/80 md:text-2xl">
              %
            </span>
          </div>

          {/* Micro progress line */}
          <div className="relative h-0.5 w-full max-w-xs overflow-hidden rounded-full bg-stroke/60">
            <m.div
              className="absolute top-0 left-0 size-full origin-left bg-linear-to-r from-accent/70 to-accent"
              style={{ scaleX: progressScaleX }}
            />
          </div>
        </div>
      </div>
    </m.output>
  );
}

export default LoadingScreen;

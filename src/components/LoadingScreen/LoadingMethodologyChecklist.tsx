import { m } from "motion/react";
import { cn } from "cn";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { TRANSITION } from "../../utils/springConfig";
import { REDUCED_MOTION_TRANSITION } from "../../utils/motionVariants";
import { BPMN_STEPS } from "./loadingData";

const CHECKLIST_SLOT_HEIGHT_PX = 50;

function getStepColorClass(isActive: boolean, isCompleted: boolean) {
  if (isActive) return "text-text-primary font-semibold";
  if (isCompleted) return "text-muted/70";
  return "text-muted/45";
}

function getStepIndexOpacity(isCompleted: boolean, isActive: boolean) {
  if (isCompleted) return 0;
  return isActive ? 1 : 0.45;
}

function getMobileDisplayIdx(activeStepIdx: number, isLastCompleted: boolean) {
  if (activeStepIdx >= 0) return activeStepIdx;
  if (isLastCompleted) return BPMN_STEPS.length - 1;
  return 0;
}

interface LoadingMethodologyChecklistProps {
  isMobile: boolean;
  activeStepIdx: number;
  completedSteps: boolean[];
}

export default function LoadingMethodologyChecklist({
  isMobile,
  activeStepIdx,
  completedSteps,
}: Readonly<LoadingMethodologyChecklistProps>) {
  const prefersReducedMotion = usePrefersReducedMotion();
  const collapsedScale = prefersReducedMotion ? 1 : 0.85;
  const indicatorTransition = prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : TRANSITION.loadingStep;
  const mobileTickerTransition = prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : indicatorTransition;
  const mobileDisplayIdx = getMobileDisplayIdx(
    activeStepIdx,
    completedSteps[BPMN_STEPS.length - 1],
  );
  return (
    <div className="flex flex-col items-start gap-3 md:col-span-6">
      <span className="font-body text-sm font-semibold text-muted/80">
        Process Modeling Methodology
      </span>
      {/* Methodology checklist (Desktop Only) */}
      {!isMobile ? (
        <div className="flex w-full max-w-md flex-col gap-1.5 text-left select-none md:gap-2">
          {BPMN_STEPS.map((step, idx) => {
            const isActive = activeStepIdx === idx;
            const isCompleted = completedSteps[idx];

            return (
              <div
                key={step.label}
                className={cn(
                  "flex items-center gap-3 font-body text-sm",
                  getStepColorClass(isActive, isCompleted),
                )}
              >
                <span className="relative flex w-5 shrink-0 items-center justify-center tabular-nums">
                  <m.span
                    initial={false}
                    animate={{
                      scale: isCompleted ? 1 : collapsedScale,
                      opacity: isCompleted ? 1 : 0,
                    }}
                    transition={indicatorTransition}
                    className="absolute inset-0 flex items-center justify-center text-sm font-bold text-accent"
                  >
                    ✓
                  </m.span>
                  <m.span
                    initial={false}
                    animate={{
                      scale: isCompleted ? collapsedScale : 1,
                      opacity: getStepIndexOpacity(isCompleted, isActive),
                    }}
                    transition={indicatorTransition}
                    className={cn(
                      "text-xs tabular-nums",
                      isActive
                        ? "font-semibold text-accent"
                        : "font-medium text-muted",
                    )}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </m.span>
                </span>
                <span
                  className={cn(
                    "inline-block origin-left text-pretty transition-transform duration-300 motion-reduce:transition-none",
                    isActive && !prefersReducedMotion && "translate-x-1",
                  )}
                >
                  {step.label}
                </span>
              </div>
            );
          })}
        </div>
      ) : null}

      {/* Compact Active Phase Badge (Mobile Only) */}
      {isMobile ? (
        <div className="flex h-16 w-full flex-col justify-center gap-1 text-left select-none">
          <div className="flex h-full items-center gap-3 font-body text-sm text-text-primary">
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-white/10 bg-white/5 text-xs font-semibold text-accent tabular-nums">
              {String(mobileDisplayIdx + 1).padStart(2, "0")}
            </span>
            <div className="relative h-checklist-slot min-w-0 flex-1 overflow-hidden">
              <m.div
                animate={{ y: -mobileDisplayIdx * CHECKLIST_SLOT_HEIGHT_PX }}
                transition={mobileTickerTransition}
                className="flex w-full flex-col"
              >
                {BPMN_STEPS.map((step, idx) => (
                  <div
                    key={step.label}
                    className="flex h-checklist-slot flex-col justify-center pr-2"
                  >
                    <span className="mb-0.5 text-sm font-medium text-accent/90 tabular-nums">
                      Phase {idx + 1} of {BPMN_STEPS.length}
                    </span>
                    <span className="block text-sm leading-snug font-semibold text-pretty text-text-primary">
                      {step.label}
                    </span>
                  </div>
                ))}
              </m.div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

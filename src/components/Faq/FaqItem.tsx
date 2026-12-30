import { startTransition } from "react";
import { Activity, Briefcase, ChevronRight, FileText, Mail } from "../Icons";
import { Accordion } from "@base-ui/react/accordion";
import { InteractiveGlass } from "../LiquidGlass/Glass";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { useAppStore } from "../../store/useAppStore";
import { navigateTo } from "../../hooks/useAppNavigation";
import { loadPdfViewerModal } from "../../lazyComponents";
import { isConnectionConstrained } from "../../utils/connection";
import { cn } from "cn";
import type { FaqItem as FaqItemType } from "../../data/faqData";

const ACTION_ICONS = {
  cv: FileText,
  work: Briefcase,
  processes: Activity,
  contact: Mail,
} as const;

interface FaqItemProps {
  item: FaqItemType;
}

type FaqAction = NonNullable<FaqItemType["actionLink"]>["action"];

export function FaqItem({ item }: Readonly<FaqItemProps>) {
  const ActionIcon = item.actionLink
    ? ACTION_ICONS[item.actionLink.action]
    : null;

  const handlePreloadAction = (action?: FaqAction) => {
    if (action === "cv" && !isConnectionConstrained()) {
      void loadPdfViewerModal();
    }
  };

  const handleAction = (action?: FaqAction) => {
    if (!action) return;
    if (action === "cv") {
      void loadPdfViewerModal();
      startTransition(() => {
        useAppStore.getState().openModal("cv");
      });
    } else {
      navigateTo(action);
    }
  };

  return (
    <Accordion.Item value={item.id} className="w-full">
      <InteractiveGlass
        as="div"
        roundedClass="rounded-2xl"
        className="w-full text-left"
      >
        <div data-no-skeleton="" className="px-5 py-4 md:px-6 md:py-5">
          <Accordion.Header className="m-0 flex w-full p-0 font-normal">
            <Accordion.Trigger className="group/trigger flex control-min-h w-full cursor-pointer items-center gap-3 text-left font-display text-lg font-normal text-balance wrap-anywhere text-text-primary transition-colors duration-200 select-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-accent/60 focus-visible:outline-none md:text-xl">
              <span className="flex shrink-0 items-center justify-center text-muted/65 transition-transform duration-300 ease-out group-data-panel-open/trigger:rotate-90 group-data-panel-open/trigger:text-accent motion-reduce:transition-none">
                <ChevronRight size={16} aria-hidden="true" />
              </span>
              <span className="flex-1">{item.question}</span>
            </Accordion.Trigger>
          </Accordion.Header>

          <Accordion.Panel
            keepMounted
            hiddenUntilFound
            className={cn(
              "h-(--accordion-panel-height) overflow-hidden accordion-panel-transition duration-350 ease-expo-out",
              "data-ending-style:h-0 data-starting-style:h-0 motion-reduce:transition-none",
            )}
          >
            <div className="pt-3 pl-7 select-text">
              <p className="text-base leading-relaxed text-pretty wrap-anywhere whitespace-pre-line text-muted select-text">
                {item.answer}
              </p>

              {item.actionLink && ActionIcon ? (
                <div className="mt-4 flex items-center py-1">
                  <LiquidGlassButton
                    type="button"
                    blur={false}
                    onClick={() => handleAction(item.actionLink?.action)}
                    onPointerEnter={() =>
                      handlePreloadAction(item.actionLink?.action)
                    }
                    onFocus={() => handlePreloadAction(item.actionLink?.action)}
                    roundedClass="rounded-full"
                    className="group/action-btn flex control-min-h cursor-pointer items-center justify-center p-optical-compact-2.5 text-sm font-semibold text-text-primary transition-colors pill-icon-start"
                    ariaLabel={item.actionLink.label}
                  >
                    <span className="flex items-center gap-2">
                      <ActionIcon
                        size={14}
                        aria-hidden="true"
                        className="shrink-0"
                      />
                      <span>{item.actionLink.label}</span>
                    </span>
                  </LiquidGlassButton>
                </div>
              ) : null}
            </div>
          </Accordion.Panel>
        </div>
      </InteractiveGlass>
    </Accordion.Item>
  );
}

import { m } from "motion/react";
import { Accordion } from "@base-ui/react/accordion";
import { InteractiveGlass } from "../LiquidGlass/Glass";
import { FaqItem } from "./FaqItem";
import { FAQ_ITEMS } from "../../data/faqData";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import {
  containerStaggerVariants,
  cardStaggerVariants,
  getSectionRevealProps,
} from "../../utils/motionVariants";

const containerVariants = containerStaggerVariants(0.05);
const cardVariants = cardStaggerVariants;

function Faq() {
  const prefersReducedMotion = usePrefersReducedMotion();

  return (
    <div className="px-6 md:px-10 lg:px-16">
      <m.div
        custom={prefersReducedMotion}
        variants={containerVariants}
        {...getSectionRevealProps()}
        className="flex flex-col gap-3"
      >
        {FAQ_ITEMS.length === 0 ? (
          <InteractiveGlass
            as="div"
            roundedClass="rounded-2xl"
            className="flex min-h-48 w-full flex-col items-center justify-center p-8 text-center text-muted sm:min-h-56"
          >
            <p className="text-base">
              No frequently asked questions currently available.
            </p>
          </InteractiveGlass>
        ) : (
          <Accordion.Root multiple className="flex flex-col gap-3">
            {FAQ_ITEMS.map((item) => (
              <m.div
                key={item.id}
                variants={cardVariants}
                custom={prefersReducedMotion}
              >
                <FaqItem item={item} />
              </m.div>
            ))}
          </Accordion.Root>
        )}
      </m.div>
    </div>
  );
}

export default Faq;

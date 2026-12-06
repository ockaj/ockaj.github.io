import { m } from "motion/react";
import { CASE_STUDIES, CASE_STUDIES_BY_ID } from "../../data/caseStudies";
import { useEntityModal } from "../../hooks/useEntityModal";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import CaseStudyCard from "./CaseStudyCard";
import CaseStudyDrawer from "./CaseStudyDrawer";
import { InteractiveGlass } from "../LiquidGlass/Glass";
import {
  containerStaggerVariants,
  cardStaggerVariants,
  getSectionRevealProps,
} from "../../utils/motionVariants";

const containerVariants = containerStaggerVariants();
const cardVariants = cardStaggerVariants;

function CaseStudies() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const modal = useEntityModal("case-study", CASE_STUDIES_BY_ID);

  return (
    <>
      <div className="px-6 md:px-10 lg:px-16">
        {CASE_STUDIES.length === 0 ? (
          <InteractiveGlass
            as="div"
            roundedClass="rounded-2xl"
            className="flex min-h-60 w-full flex-col items-center justify-center p-8 text-center text-muted sm:min-h-72"
          >
            <p className="text-base">No case studies currently available.</p>
          </InteractiveGlass>
        ) : (
          <m.div
            custom={prefersReducedMotion}
            className="space-y-6 md:space-y-8"
            variants={containerVariants}
            {...getSectionRevealProps()}
          >
            {CASE_STUDIES.map((study) => (
              <m.div
                key={study.id}
                variants={cardVariants}
                custom={prefersReducedMotion}
              >
                <CaseStudyCard study={study} onOpen={modal.open} />
              </m.div>
            ))}
          </m.div>
        )}
      </div>

      {/* Drawer */}
      <CaseStudyDrawer study={modal.displayed} {...modal.drawerProps} />
    </>
  );
}

export default CaseStudies;

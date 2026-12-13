import { m, type Variants } from "motion/react";
import { ArrowUpRight, Mail } from "./Icons";
import BpmnNodeBadge from "./Bpmn/BpmnNodeBadge";
import { LiquidGlassButton } from "./LiquidGlass/Button";
import { CONTACT_EMAIL } from "../constants/contact";
import { usePrefersReducedMotion } from "../hooks/useMediaQuery";

import {
  REDUCED_MOTION_TRANSITION,
  SECTION_TRANSITION,
  getSectionRevealProps,
} from "../utils/motionVariants";

const contactRevealVariants: Variants = {
  hidden: (prefersReducedMotion: boolean | null) => ({
    opacity: 0,
    y: prefersReducedMotion ? 0 : 30,
  }),
  visible: (prefersReducedMotion: boolean | null) => ({
    opacity: 1,
    y: 0,
    transition: prefersReducedMotion
      ? REDUCED_MOTION_TRANSITION
      : SECTION_TRANSITION,
  }),
};

const SOCIALS = [
  {
    label: "GitHub",
    href: "https://github.com/ockaj",
    path: "M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z",
  },
  {
    label: "X (Twitter)",
    href: "https://x.com/onkozinternetu",
    path: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
  },
];

function ContactSection() {
  const prefersReducedMotion = usePrefersReducedMotion();
  const revealProps = getSectionRevealProps();

  return (
    <section
      id="contact"
      className="relative flex w-full flex-col items-center justify-center py-20 md:py-32"
    >
      <div className="relative z-10 w-full">
        <m.div
          custom={prefersReducedMotion}
          variants={contactRevealVariants}
          {...revealProps}
          className="mx-auto max-w-300 px-6 pb-2 text-center md:px-10 lg:px-16"
        >
          <p className="mb-5 flex items-center justify-center gap-2 text-base font-medium text-pretty text-muted/95">
            <BpmnNodeBadge type="end-event-none" />
            End of the flow
          </p>
          <h2 className="leading-1.1 mb-6 pb-2 font-display text-headline-hero tracking-tight text-balance text-text-primary italic">
            Let&apos;s talk
          </h2>
          <p className="mx-auto mb-10 max-w-xl text-base leading-relaxed text-pretty text-muted md:text-lg">
            Available for part-time junior analyst roles and process modeling
            projects during my Master&apos;s studies, and full-time roles after
            2027.
          </p>
        </m.div>
        <m.div
          custom={prefersReducedMotion}
          variants={contactRevealVariants}
          {...revealProps}
        >
          <div className="mx-auto max-w-300 px-6 text-center md:px-10 lg:px-16">
            <div className="mx-auto flex flex-col items-center justify-center gap-3 sm:flex-row sm:flex-wrap sm:gap-6">
              {/* Email button wrapper */}
              <div className="flex w-full max-w-sm justify-center sm:w-auto sm:max-w-none">
                <LiquidGlassButton
                  variant="tinted"
                  href={`mailto:${CONTACT_EMAIL}`}
                  className="group/email-btn w-full justify-center p-optical-pill-3.5 text-sm whitespace-nowrap pill-icon-end pill-icon-start sm:w-auto sm:p-optical-pill-4 sm:text-base"
                  ariaLabel={`Send email to ${CONTACT_EMAIL}`}
                >
                  <span className="flex w-full items-center justify-center gap-2">
                    <Mail aria-hidden="true" size={16} className="shrink-0" />
                    <span className="xs:hidden">Email me</span>
                    <span className="hidden xs:inline">{CONTACT_EMAIL}</span>
                    <ArrowUpRight
                      aria-hidden="true"
                      size={16}
                      className="shrink-0 transition-transform duration-300 group-hover/email-btn:translate-x-0.5 group-hover/email-btn:-translate-y-0.5"
                    />
                  </span>
                </LiquidGlassButton>
              </div>

              {/* Social buttons wrapper */}
              <div className="flex w-full max-w-sm flex-row justify-center gap-3 sm:w-auto sm:max-w-none sm:gap-6">
                {SOCIALS.map((social) => (
                  <LiquidGlassButton
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group/social-btn flex-1 p-optical-pill-3.5 text-sm whitespace-nowrap pill-icon-end pill-icon-start sm:flex-initial sm:p-optical-pill-4"
                    ariaLabel={`Visit ${social.label}`}
                  >
                    <span className="flex w-full items-center justify-center gap-2">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="size-3.5 shrink-0"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <path d={social.path} />
                      </svg>
                      <span>{social.label}</span>
                      <ArrowUpRight
                        aria-hidden="true"
                        size={16}
                        className="shrink-0 transition-transform duration-300 group-hover/social-btn:translate-x-0.5 group-hover/social-btn:-translate-y-0.5"
                      />
                    </span>
                  </LiquidGlassButton>
                ))}
              </div>
            </div>
          </div>
        </m.div>
      </div>
    </section>
  );
}

export default ContactSection;

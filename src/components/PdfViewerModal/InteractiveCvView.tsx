import { useState, type ReactNode } from "react";
import { m, LayoutGroup } from "motion/react";
import { Mail, Phone, MapPin, Languages } from "../Icons";
import { LiquidGlassButton } from "../LiquidGlass/Button";
import { StaticGlass } from "../LiquidGlass/StaticGlass";
import { Tabs, Tab } from "../LiquidGlass/Tabs";
import { usePrefersReducedMotion } from "../../hooks/useMediaQuery";
import { SPRING } from "../../utils/springConfig";
import { REDUCED_MOTION_TRANSITION } from "../../utils/motionVariants";
import { cn } from "cn";
import { CV_DATA, type CvDataLanguageSection } from "../../data/cvData";

const PHONE_PREFIX_REGEX = /^[+\d]/;
const NON_PHONE_CHARS_RE = /[^\d+]/g;

function BulletList({
  bullets,
  className = "list-none space-y-2",
}: Readonly<{ bullets: readonly string[]; className?: string }>) {
  return (
    <ul className={className}>
      {bullets.map((bullet) => (
        <li
          key={bullet}
          className="flex items-start gap-2.5 text-sm leading-relaxed text-pretty text-muted/90"
        >
          <span
            aria-hidden="true"
            className="shrink-0 text-white/25 select-none"
          >
            —
          </span>
          <span className="wrap-anywhere">{bullet}</span>
        </li>
      ))}
    </ul>
  );
}

interface CvSectionProps<T> {
  data: T;
  lang: "en" | "sk";
}

function parseSkillItem(raw: string): { title: string; subtitle?: string } {
  const parenStart = raw.indexOf(" (");
  if (parenStart !== -1 && raw.endsWith(")")) {
    return {
      title: raw.slice(0, parenStart).trim(),
      subtitle: raw.slice(parenStart + 2, -1).trim(),
    };
  }
  return { title: raw.trim() };
}

interface CvSectionCardProps {
  title: string;
  isEmpty?: boolean;
  emptyMessage?: string;
  emptyClassName?: string;
  bodyClassName?: string;
  children: ReactNode;
}

function CvSectionCard({
  title,
  isEmpty = false,
  emptyMessage,
  emptyClassName = "p-5 text-center text-muted md:p-6",
  bodyClassName = "space-y-6 p-5 md:p-6",
  children,
}: Readonly<CvSectionCardProps>) {
  return (
    <section className="space-y-3">
      <h2 className="text-sm font-medium text-muted">{title}</h2>
      <StaticGlass
        blur={false}
        roundedClass="rounded-2xl"
        className="block w-full text-left"
      >
        {isEmpty ? (
          <div className={emptyClassName}>
            <p className="text-sm text-muted">{emptyMessage}</p>
          </div>
        ) : (
          <div className={bodyClassName}>{children}</div>
        )}
      </StaticGlass>
    </section>
  );
}

function CvExperienceSection({
  data,
  lang,
}: Readonly<CvSectionProps<CvDataLanguageSection["experience"]>>) {
  return (
    <CvSectionCard
      title={data.title}
      isEmpty={data.items.length === 0}
      emptyMessage={
        lang === "sk"
          ? "Žiadne záznamy o praxi."
          : "No work experience entries available."
      }
    >
      {data.items.map((job, idx) => (
        <div
          key={`${job.company}-${job.role}`}
          className={idx > 0 ? "border-t border-white/8 pt-6" : ""}
        >
          <div className="mb-3 space-y-1">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <h3 className="text-base leading-tight font-semibold text-balance text-text-primary md:text-lg">
                {job.role}
              </h3>
              <span className="shrink-0 text-sm text-muted tabular-nums">
                {job.period}
              </span>
            </div>
            <p className="text-sm text-pretty text-muted md:text-base">
              {job.company}
            </p>
          </div>
          <BulletList bullets={job.bullets} />
        </div>
      ))}
    </CvSectionCard>
  );
}

function CvEducationSection({
  data,
  lang,
}: Readonly<CvSectionProps<CvDataLanguageSection["education"]>>) {
  return (
    <CvSectionCard
      title={data.title}
      isEmpty={data.items.length === 0}
      emptyMessage={
        lang === "sk"
          ? "Žiadne záznamy o vzdelaní."
          : "No education records available."
      }
    >
      {data.items.map((edu, idx) => (
        <div
          key={`${edu.school}-${edu.degree}`}
          className={idx > 0 ? "border-t border-white/8 pt-6" : ""}
        >
          <div className="space-y-1">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <h3 className="text-base leading-tight font-semibold text-balance text-text-primary md:text-lg">
                {edu.degree}
              </h3>
              <span className="shrink-0 text-sm text-muted tabular-nums">
                {edu.period}
              </span>
            </div>
            <p className="text-sm text-pretty text-muted md:text-base">
              {edu.school}
            </p>
          </div>

          {edu.details ? (
            <div className="mt-3.5 space-y-2 pl-4 sm:pl-5">
              <p className="text-sm font-medium text-balance text-text-primary/95 md:text-base">
                {edu.details.thesisTitle}
              </p>
              <BulletList bullets={edu.details.bullets} />
            </div>
          ) : null}
        </div>
      ))}
    </CvSectionCard>
  );
}

function CvCertificatesSection({
  data,
  lang,
}: Readonly<
  CvSectionProps<NonNullable<CvDataLanguageSection["certificates"]>>
>) {
  return (
    <CvSectionCard
      title={data.title}
      isEmpty={data.items.length === 0}
      emptyMessage={
        lang === "sk" ? "Žiadne certifikáty." : "No certificates available."
      }
    >
      {data.items.map((cert, idx) => (
        <div
          key={`${cert.issuer}-${cert.name}`}
          className={idx > 0 ? "border-t border-white/8 pt-6" : ""}
        >
          <div className="space-y-1">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
              <h3 className="text-base leading-tight font-semibold text-balance text-text-primary md:text-lg">
                {cert.name}
              </h3>
              <span className="shrink-0 text-sm text-muted tabular-nums">
                {cert.date}
              </span>
            </div>
            <p className="text-sm text-pretty text-muted md:text-base">
              {cert.issuer}
            </p>
          </div>

          {cert.bullets && cert.bullets.length > 0 ? (
            <div className="mt-3.5">
              <BulletList bullets={cert.bullets} />
            </div>
          ) : null}
        </div>
      ))}
    </CvSectionCard>
  );
}

function CvSkillsSection({
  data,
  lang,
}: Readonly<CvSectionProps<CvDataLanguageSection["skills"]>>) {
  return (
    <CvSectionCard
      title={data.title}
      isEmpty={data.categories.length === 0}
      emptyMessage={lang === "sk" ? "Žiadne zručnosti." : "No skills listed."}
      emptyClassName="space-y-5 p-5 md:p-6"
      bodyClassName="space-y-5 p-5 md:p-6"
    >
      {data.categories.map((cat, idx) => (
        <div
          key={cat.name}
          className={cn(
            "space-y-2.5",
            idx > 0 && "border-t border-white/8 pt-5",
          )}
        >
          <h3 className="text-sm font-semibold tracking-wide text-text-primary">
            {cat.name}
          </h3>
          <ul className="space-y-2">
            {cat.items.map((skill) => {
              const { title, subtitle } = parseSkillItem(skill);
              return (
                <li
                  key={skill}
                  className="text-sm leading-relaxed text-pretty text-muted/90 transition-colors duration-150 hover:text-text-primary"
                >
                  <span className="block wrap-anywhere text-text-primary/90">
                    {title}
                  </span>
                  {subtitle ? (
                    <span className="block text-sm wrap-anywhere text-muted/70">
                      {subtitle}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </CvSectionCard>
  );
}

function CvLanguagesSection({
  data,
  lang,
}: Readonly<CvSectionProps<CvDataLanguageSection["languages"]>>) {
  return (
    <CvSectionCard
      title={data.title}
      isEmpty={data.items.length === 0}
      emptyMessage={lang === "sk" ? "Žiadne jazyky." : "No languages listed."}
      emptyClassName="p-5 md:p-6"
      bodyClassName="p-5 md:p-6"
    >
      <div className="divide-y divide-white/8">
        {data.items.map((langItem) => (
          <div
            key={langItem.name}
            className="flex items-center justify-between py-3 text-sm first:pt-0 last:pb-0"
          >
            <span className="font-medium text-text-primary">
              {langItem.name}
            </span>
            <span className="font-medium text-accent tabular-nums">
              {langItem.level}
            </span>
          </div>
        ))}
      </div>
    </CvSectionCard>
  );
}

const CONTACT_PILL_CLASS =
  "inline-flex min-h-8 items-center p-optical-compact-1.5 pill-icon-start text-sm font-normal text-muted";

const CV_LANGS = ["en", "sk"] as const;

interface CvPhoneContactProps {
  phone: string;
  lang: "en" | "sk";
  prefersReducedMotion: boolean;
}

function CvPhoneContact({
  phone,
  lang,
  prefersReducedMotion,
}: Readonly<CvPhoneContactProps>) {
  if (!phone) return null;

  const directionMultiplier = lang === "sk" ? 1 : -1;
  const xOffset = prefersReducedMotion ? 0 : 6 * directionMultiplier;
  const textTransition = prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : SPRING.stage;

  const phoneText = (
    <m.span
      key={phone}
      initial={{
        opacity: 0,
        x: xOffset,
      }}
      animate={{ opacity: 1, x: 0 }}
      transition={textTransition}
      className="inline-block whitespace-nowrap"
    >
      {phone}
    </m.span>
  );

  if (PHONE_PREFIX_REGEX.test(phone)) {
    return (
      <LiquidGlassButton
        blur={false}
        href={`tel:${phone.replace(NON_PHONE_CHARS_RE, "")}`}
        className={cn(
          CONTACT_PILL_CLASS,
          "transition-colors hover:text-text-primary",
        )}
        innerClassName="inline-flex items-center gap-1.5 font-normal"
        ariaLabel={`Call ${phone}`}
      >
        <Phone size={14} className="shrink-0 text-accent" />
        {phoneText}
      </LiquidGlassButton>
    );
  }

  return (
    <StaticGlass
      as="span"
      blur={false}
      roundedClass="rounded-full"
      className={CONTACT_PILL_CLASS}
      innerClassName="inline-flex items-center gap-1.5 font-normal"
    >
      <Phone size={14} className="shrink-0 text-accent" />
      {phoneText}
    </StaticGlass>
  );
}

interface InteractiveCvViewProps {
  lang: "en" | "sk";
  onLangChange: (lang: "en" | "sk") => void;
}

export function InteractiveCvView({
  lang,
  onLangChange,
}: Readonly<InteractiveCvViewProps>) {
  const activeCv = CV_DATA[lang];
  const prefersReducedMotion = usePrefersReducedMotion();
  const [initialLang] = useState(lang);
  const [hasMountedAlternate, setHasMountedAlternate] = useState(false);

  if (lang !== initialLang && !hasMountedAlternate) {
    setHasMountedAlternate(true);
  }

  const visibleLangs = hasMountedAlternate
    ? CV_LANGS
    : ([initialLang] as const);

  const directionMultiplier = lang === "sk" ? 1 : -1;
  const roleXOffset = prefersReducedMotion ? 0 : 8 * directionMultiplier;
  const locationXOffset = prefersReducedMotion ? 0 : 6 * directionMultiplier;
  const headerTransition = prefersReducedMotion
    ? REDUCED_MOTION_TRANSITION
    : SPRING.stage;

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      {/* Dossier Header Card */}
      <StaticGlass
        blur={false}
        roundedClass="rounded-2xl"
        className="block w-full text-left"
      >
        <div lang={lang} className="p-6 md:p-8">
          <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
            <div className="space-y-1.5">
              <h2 className="font-display text-3xl tracking-tight text-balance wrap-break-word text-text-primary md:text-4xl">
                {activeCv.title}
              </h2>
              <m.p
                key={activeCv.role}
                initial={{
                  opacity: 0,
                  x: roleXOffset,
                }}
                animate={{ opacity: 1, x: 0 }}
                transition={headerTransition}
                className="font-body text-sm font-normal text-pretty wrap-break-word text-muted md:text-base"
              >
                {activeCv.role}
              </m.p>

              {/* Contacts Strip */}
              <LayoutGroup id="cv-contact-strip">
                <div className="flex flex-wrap items-center gap-2 pt-3 text-sm text-muted tabular-nums">
                  <m.span
                    layout={!prefersReducedMotion}
                    transition={headerTransition}
                    className="inline-flex"
                  >
                    <StaticGlass
                      as="span"
                      blur={false}
                      roundedClass="rounded-full"
                      className={CONTACT_PILL_CLASS}
                      innerClassName="inline-flex items-center gap-1.5 font-normal"
                    >
                      <MapPin size={14} className="shrink-0 text-accent" />
                      <m.span
                        key={activeCv.location}
                        initial={{
                          opacity: 0,
                          x: locationXOffset,
                        }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={headerTransition}
                        className="inline-block whitespace-nowrap"
                      >
                        {activeCv.location}
                      </m.span>
                    </StaticGlass>
                  </m.span>

                  <m.span
                    layout={prefersReducedMotion ? false : "position"}
                    transition={headerTransition}
                    className="inline-flex"
                  >
                    <LiquidGlassButton
                      blur={false}
                      href={`mailto:${activeCv.email}`}
                      className={cn(
                        CONTACT_PILL_CLASS,
                        "transition-colors hover:text-text-primary",
                      )}
                      innerClassName="inline-flex items-center gap-1.5 font-normal"
                      ariaLabel={`Email ${activeCv.email}`}
                    >
                      <Mail size={14} className="shrink-0 text-accent" />
                      <m.span
                        key={lang}
                        initial={{
                          opacity: 0,
                          x: locationXOffset,
                        }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={headerTransition}
                        className="inline-block whitespace-nowrap"
                      >
                        {activeCv.email}
                      </m.span>
                    </LiquidGlassButton>
                  </m.span>

                  <m.span
                    layout={!prefersReducedMotion}
                    transition={headerTransition}
                    className="inline-flex"
                  >
                    <CvPhoneContact
                      phone={activeCv.phone}
                      lang={lang}
                      prefersReducedMotion={prefersReducedMotion}
                    />
                  </m.span>
                </div>
              </LayoutGroup>
            </div>

            {/* Language Toggler */}
            <div className="flex shrink-0 items-center self-start md:self-auto">
              <Tabs
                value={lang}
                onChange={onLangChange}
                layoutId="cv-language-pill"
                variant="segmented"
                aria-label="CV language"
                className="segmented-tabs inline-grid grid-cols-2"
              >
                <Tab
                  value="en"
                  className="relative flex toolbar-item-h cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium tracking-wide whitespace-nowrap text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                  activeClassName="font-semibold text-text-primary"
                >
                  <Languages size={14} className="shrink-0" />
                  <span>EN</span>
                </Tab>
                <Tab
                  value="sk"
                  className="relative flex toolbar-item-h cursor-pointer items-center justify-center gap-1.5 rounded-lg px-3 text-sm font-medium tracking-wide whitespace-nowrap text-muted transition-colors duration-200 select-none hover:text-text-primary focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none"
                  activeClassName="font-semibold text-text-primary"
                >
                  <Languages size={14} className="shrink-0" />
                  <span>SK</span>
                </Tab>
              </Tabs>
            </div>
          </div>
        </div>
      </StaticGlass>

      {/* Main Content Grid Stage */}
      <div className="grid w-full grid-cols-1 grid-rows-1">
        {visibleLangs.map((gridLang) => {
          const isSelected = lang === gridLang;
          const data = CV_DATA[gridLang];
          const offsetDirection = gridLang === "sk" ? 1 : -1;
          const xOffset = prefersReducedMotion ? 0 : 14 * offsetDirection;
          const activeSpring = isSelected ? SPRING.stage : SPRING.stageExit;
          const stageTransition = prefersReducedMotion
            ? REDUCED_MOTION_TRANSITION
            : activeSpring;

          return (
            <m.div
              key={gridLang}
              lang={gridLang}
              aria-hidden={!isSelected}
              inert={!isSelected}
              initial={
                gridLang === initialLang ? false : { opacity: 0, x: xOffset }
              }
              animate={
                isSelected ? { opacity: 1, x: 0 } : { opacity: 0, x: xOffset }
              }
              transition={stageTransition}
              className={cn(
                "col-start-1 row-start-1 w-full",
                isSelected ? "pointer-events-auto" : "pointer-events-none",
              )}
            >
              <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
                {/* Left Column: Summary, Experience, Education, Certificates */}
                <div className="space-y-8 lg:col-span-2">
                  {/* Profile Section */}
                  <section className="space-y-3">
                    <h2 className="text-sm font-medium text-muted">
                      {data.profile.title}
                    </h2>
                    <StaticGlass
                      blur={false}
                      roundedClass="rounded-2xl"
                      className="block w-full text-left"
                    >
                      <div className="p-5 md:p-6">
                        <p className="font-body text-sm leading-relaxed text-pretty text-text-primary/90 md:text-base">
                          {data.profile.text}
                        </p>
                      </div>
                    </StaticGlass>
                  </section>

                  <CvExperienceSection data={data.experience} lang={gridLang} />
                  <CvEducationSection data={data.education} lang={gridLang} />
                  {data.certificates ? (
                    <CvCertificatesSection
                      data={data.certificates}
                      lang={gridLang}
                    />
                  ) : null}
                </div>

                {/* Right Column: Skills & Languages */}
                <div className="space-y-8">
                  <CvSkillsSection data={data.skills} lang={gridLang} />
                  <CvLanguagesSection data={data.languages} lang={gridLang} />
                </div>
              </div>
            </m.div>
          );
        })}
      </div>
    </div>
  );
}

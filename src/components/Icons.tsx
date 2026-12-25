import type { ReactNode, SVGProps } from "react";

interface IconProps extends Omit<
  SVGProps<SVGSVGElement>,
  "viewBox" | "fill" | "strokeWidth"
> {
  size?: number | string;
}

function IconBase({
  size = 20,
  children,
  "aria-hidden": ariaHidden,
  "aria-label": ariaLabel,
  ...props
}: Readonly<IconProps & { children: ReactNode }>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      aria-hidden={ariaLabel ? ariaHidden : (ariaHidden ?? true)}
      aria-label={ariaLabel}
      role={ariaLabel ? (props.role ?? "img") : props.role}
      {...props}
    >
      {children}
    </svg>
  );
}

export function Check(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M4.5 10.25L8.25 14L15.5 6.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function X(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M5 5L15 15M15 5L5 15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function Menu(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M3 4.75H17M3 10H17M3 15.25H17"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function ArrowUp(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M10 15.5V4.5M5.5 9L10 4.5L14.5 9"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function ArrowUpRight(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M5.5 14.5L14.5 5.5M7.5 5.5H14.5V12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function ChevronDown(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M5 7.5L10 12.5L15 7.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function ChevronLeft(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M12 5L7 10L12 15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function ChevronRight(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M8 5L13 10L8 15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function Plus(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M10 4.5V15.5M4.5 10H15.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function Minus(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M4.5 10H15.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function Maximize2(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M12.75 2.75H17.25V7.25M17.25 2.75L11.75 8.25M7.25 17.25H2.75V12.75M2.75 17.25L8.25 11.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function Download(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M2.75 12.25V15A1.75 1.75 0 0 0 4.5 16.75H15.5A1.75 1.75 0 0 0 17.25 15V12.25Z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M10 2V11.75M6.5 8.5L10 12L13.5 8.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.75 12.25V15A1.75 1.75 0 0 0 4.5 16.75H15.5A1.75 1.75 0 0 0 17.25 15V12.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function ExternalLink(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <rect
        x="2.75"
        y="6.25"
        width="11"
        height="11"
        rx="1.75"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M9.25 6.25H4.5A1.75 1.75 0 0 0 2.75 8V15.5A1.75 1.75 0 0 0 4.5 17.25H12A1.75 1.75 0 0 0 13.75 15.5V10.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.75 2.75H17.25V8.25M17.25 2.75L9.5 10.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function FileText(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M5.75 2.5H11.5L16 7V15.75A1.75 1.75 0 0 1 14.25 17.5H5.75A1.75 1.75 0 0 1 4 15.75V4.25A1.75 1.75 0 0 1 5.75 2.5Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M11.5 2.5V5.75A1.25 1.25 0 0 0 12.75 7H16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 10.5H13M7 13.75H11"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function BookOpen(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M2.75 4.75A1.5 1.5 0 0 1 4.25 3.25H7.25A2.75 2.75 0 0 1 10 6A2.75 2.75 0 0 1 12.75 3.25H15.75A1.5 1.5 0 0 1 17.25 4.75V13.75A1.25 1.25 0 0 1 16 15H12.5A2.5 2.5 0 0 0 10 16.5A2.5 2.5 0 0 0 7.5 15H4A1.25 1.25 0 0 1 2.75 13.75V4.75Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M10 6V16.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function MessageSquare(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M4.75 3.5H15.25A1.75 1.75 0 0 1 17 5.25V12.25A1.75 1.75 0 0 1 15.25 14H7L3.5 17V5.25A1.75 1.75 0 0 1 4.75 3.5Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M6.75 7.5H13.25M6.75 10.5H10.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function Clock(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <circle
        cx="10"
        cy="10"
        r="7.75"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M10 5.5V10L13 11.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function Activity(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M2.5 10H5.75L7.75 4.25L12.25 15.75L14.25 10H17.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function BoxIcon(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M9.15 2.95L3.85 5.95A1.5 1.5 0 0 0 3.1 7.25V12.75A1.5 1.5 0 0 0 3.85 14.05L9.15 17.05A1.7 1.7 0 0 0 10.85 17.05L16.15 14.05A1.5 1.5 0 0 0 16.9 12.75V7.25A1.5 1.5 0 0 0 16.15 5.95L10.85 2.95A1.7 1.7 0 0 0 9.15 2.95Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 6.5L10 10.25L16.5 6.5M10 10.25V17.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function Zap(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M11 2.5L4.25 11H10L9 17.5L15.75 9H10L11 2.5Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function Database(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M3.25 4.75A6.75 2.5 0 0 1 16.75 4.75V15.25A6.75 2.5 0 0 1 3.25 15.25V4.75Z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <ellipse
        cx="10"
        cy="4.75"
        rx="6.75"
        ry="2.5"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M3.25 4.75V15.25A6.75 2.5 0 0 0 16.75 15.25V4.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3.25 10A6.75 2.5 0 0 0 16.75 10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function Briefcase(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <rect
        x="2.75"
        y="6"
        width="14.5"
        height="10.25"
        rx="1.75"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M7.25 6V4.5A1.25 1.25 0 0 1 8.5 3.25H11.5A1.25 1.25 0 0 1 12.75 4.5V6"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.75 10.5H17.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function Palette(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M10 2.25A7.75 7.75 0 1 0 12.75 17.25A1.5 1.5 0 0 0 12.5 14.5A1.5 1.5 0 0 1 13.75 11.75H15.5A2.25 2.25 0 0 0 17.75 9.5A7.25 7.25 0 0 0 10 2.25Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="6.75" cy="7.25" r="1" fill="currentColor" />
      <circle cx="10.75" cy="5.75" r="1" fill="currentColor" />
      <circle cx="5.75" cy="11.25" r="1" fill="currentColor" />
    </IconBase>
  );
}

export function Mail(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <rect
        x="2.75"
        y="4.25"
        width="14.5"
        height="11.5"
        rx="1.75"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M3.5 5.5L10 10.5L16.5 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function Phone(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M4.75 3.25H7.5L9 6.75L7.25 8.25A9.5 9.5 0 0 0 11.75 12.75L13.25 11L16.75 12.5V15.25A1.5 1.5 0 0 1 15.25 16.75C8.9 16.75 3.25 11.1 3.25 4.75A1.5 1.5 0 0 1 4.75 3.25Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function MapPin(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M10 17.25C10 17.25 15.25 12.5 15.25 8.25A5.25 5.25 0 1 0 4.75 8.25C4.75 12.5 10 17.25 10 17.25ZM10 10.25A2 2 0 1 0 10 6.25A2 2 0 1 0 10 10.25Z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M10 17.25C10 17.25 15.25 12.5 15.25 8.25A5.25 5.25 0 1 0 4.75 8.25C4.75 12.5 10 17.25 10 17.25Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="8.25" r="2" stroke="currentColor" strokeWidth="1.5" />
    </IconBase>
  );
}

export function Languages(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <circle
        cx="10"
        cy="10"
        r="7.75"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <ellipse
        cx="10"
        cy="10"
        rx="3.25"
        ry="7.75"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M2.25 10H17.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

export function Home(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M2.75 8.75L10 2.5L17.25 8.75V15.5A1.75 1.75 0 0 1 15.5 17.25H4.5A1.75 1.75 0 0 1 2.75 15.5V8.75Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7.75 17.25V12.5A1.25 1.25 0 0 1 9 11.25H11A1.25 1.25 0 0 1 12.25 12.5V17.25"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </IconBase>
  );
}

export function HelpCircle(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <circle
        cx="10"
        cy="10"
        r="7.75"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
      />
      <path
        d="M7.75 7.75A2.25 2.25 0 0 1 12.25 7.75C12.25 9.25 10 9.5 10 10.75"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="10" cy="14" r="1" fill="currentColor" />
    </IconBase>
  );
}

export function Sparkles(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <path
        d="M9 1.75C9.7 6.8 11.7 8.8 16.75 9.5C11.7 10.2 9.7 12.2 9 17.25C8.3 12.2 6.3 10.2 1.25 9.5C6.3 8.8 8.3 6.8 9 1.75Z"
        fill="currentColor"
        fillOpacity="0.18"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15.75 13C16 14.55 16.7 15.25 18.25 15.5C16.7 15.75 16 16.45 15.75 18C15.5 16.45 14.8 15.75 13.25 15.5C14.8 15.25 15.5 14.55 15.75 13Z"
        fill="currentColor"
      />
    </IconBase>
  );
}

export function Loader2(props: Readonly<IconProps>) {
  return (
    <IconBase {...props}>
      <circle
        cx="10"
        cy="10"
        r="7.75"
        stroke="currentColor"
        strokeOpacity="0.18"
        strokeWidth="1.5"
      />
      <path
        d="M10 2.25A7.75 7.75 0 0 1 17.75 10"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </IconBase>
  );
}

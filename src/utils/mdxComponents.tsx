import type { ComponentProps, JSX, ReactNode } from "react";

const EXTERNAL_HTTP_RE = /^https?:\/\//i;

export interface MdxComponentsMap {
  readonly table?: (props: ComponentProps<"table">) => JSX.Element;
  readonly td?: (props: ComponentProps<"td">) => JSX.Element;
  readonly a?: (props: ComponentProps<"a">) => JSX.Element;
}

function renderRatingIndicator(text: string): JSX.Element | null {
  const trimmed = text.trim();
  switch (trimmed) {
    case "Very High":
    case "High":
      return (
        <span className="font-medium whitespace-nowrap text-text-primary">
          {trimmed}
        </span>
      );
    case "Medium-High":
    case "Medium":
      return (
        <span className="whitespace-nowrap text-text-primary/75">
          {trimmed}
        </span>
      );
    case "Low-Medium":
    case "Low":
    case "Very Low":
      return <span className="whitespace-nowrap text-muted/50">{trimmed}</span>;
    default:
      return null;
  }
}

function getSingleText(children: ReactNode): string | null {
  if (typeof children === "string") return children;
  if (
    Array.isArray(children) &&
    children.length === 1 &&
    typeof children[0] === "string"
  ) {
    return children[0];
  }
  return null;
}

export const mdxComponents: MdxComponentsMap = {
  table: (props: ComponentProps<"table">) => (
    <div className="table-container" data-base-ui-swipe-ignore="x">
      <table {...props} />
    </div>
  ),
  td: ({ children, ...props }: ComponentProps<"td">) => {
    const singleText = getSingleText(children);
    const indicator = singleText ? renderRatingIndicator(singleText) : null;
    return <td {...props}>{indicator ?? children}</td>;
  },
  a: ({ href, children, ...props }: ComponentProps<"a">) => {
    const isExternal = Boolean(href && EXTERNAL_HTTP_RE.test(href));
    return (
      <a
        {...props}
        href={href}
        target={isExternal ? "_blank" : props.target}
        rel={isExternal ? "noopener noreferrer" : props.rel}
      >
        {children}
      </a>
    );
  },
};

import { type ReactNode } from "react";
import { StaticTabButton } from "./internal/StaticTabButton";
import type { TabButtonBaseProps } from "./internal/tabButtonShared";
import { TabsProvider, type TabsShellProps } from "./internal/TabsShell";
import { useTabsShellController } from "./internal/useTabsShell";
import type { TabValue } from "./internal/tabScaleMath";
import { DEFAULT_STYLE } from "./internal/types";

type TabsProps<T extends string | number = string | number> = TabsShellProps<T>;

type TabProps = TabButtonBaseProps;

function Tabs<T extends TabValue>({
  value,
  onChange,
  layoutId,
  orientation = "horizontal",
  children,
  variant = "capsule",
  roundedClass,
  className = "",
  highlightClassName = "navbar-highlight-flat",
  highlightStyle = DEFAULT_STYLE,
  style,
  listRole = "tablist",
  disableAnimation = false,
  ...rest
}: Readonly<TabsProps<T>>): ReactNode {
  const shell = useTabsShellController({
    value,
    layoutId,
    orientation,
    disableAnimation,
  });

  return (
    <TabsProvider
      shell={shell}
      onChange={onChange as ((val: TabValue) => void) | undefined}
      layoutId={layoutId}
      orientation={orientation}
      variant={variant}
      roundedClass={roundedClass}
      className={className}
      highlightClassName={highlightClassName}
      highlightStyle={highlightStyle}
      style={style}
      role={listRole}
      enableSharedRipple={!shell.prefersReducedMotion}
      htmlProps={rest}
    >
      {children}
    </TabsProvider>
  );
}

Tabs.displayName = "Tabs";

function Tab(props: Readonly<TabProps>) {
  return <StaticTabButton {...props} />;
}

Tab.displayName = "Tab";

export { Tabs, Tab };

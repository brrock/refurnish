import type { ComponentProps, ReactNode } from "react";
import { ChevronDownIcon } from "~/classicIcons";
import { cn } from "../../lib/utils";

const tones = {
  muted: { label: "text-sidebar-muted-foreground", line: "bg-sidebar-border/50" },
  emphasized: { label: "text-sidebar-foreground/80", line: "bg-sidebar-foreground/25" },
  accent: { label: "text-primary", line: "bg-primary/50" },
  warning: { label: "text-warning-foreground", line: "bg-warning/35" },
  success: { label: "text-success-foreground", line: "bg-success/35" },
  info: { label: "text-info-foreground", line: "bg-info/35" },
} as const;

export function CollapsibleSectionHeader({
  children,
  expanded,
  tone = "muted",
  variant = "default",
  accessory,
  ...buttonProps
}: Omit<ComponentProps<"button">, "className" | "style" | "aria-expanded"> & {
  expanded: boolean;
  tone?: keyof typeof tones;
  /** `plain` is the title and its count alone: no rule, no chevron. Closed, it reads fainter. */
  variant?: "default" | "panel" | "plain";
  accessory?: ReactNode;
}) {
  const plain = variant === "plain";
  return (
    <button
      {...buttonProps}
      type="button"
      aria-expanded={expanded}
      className={cn(
        "flex h-8 w-full cursor-pointer items-center gap-2 rounded-md text-left text-inbox-detail font-medium transition-colors hover:bg-sidebar-row-hover/70 hover:text-sidebar-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring/70",
        variant === "panel" ? "ps-2 pe-2.5" : "px-2",
        !expanded && tone === "muted"
          ? "text-sidebar-muted-foreground/75"
          : cn(tones[tone].label, !expanded && "opacity-75"),
      )}
    >
      <span className="inline-flex min-w-0 items-center truncate">{children}</span>
      {plain ? null : (
        <span
          aria-hidden
          // A header with a trailing count drops its rule so it doesn't read as a leader.
          className={cn("h-px min-w-2 flex-1", tones[tone].line, accessory && "invisible")}
        />
      )}
      {accessory}
      {plain ? null : (
        <ChevronDownIcon
          aria-hidden
          className={cn(
            "size-3.5 shrink-0 opacity-75 transition-transform duration-150",
            !expanded && "-rotate-90",
          )}
        />
      )}
    </button>
  );
}

export function SectionHeaderStatus({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 text-3xs leading-none text-destructive-foreground">{children}</span>
  );
}

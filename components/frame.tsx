import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type Props = {
  /** Sits in the gray band above the inner card. */
  header?: ReactNode;
  children: ReactNode;
  className?: string;
  headerClassName?: string;
  innerClassName?: string;
};

/**
 * Gray outer frame with the content on an inner card. Radii are concentric:
 * outer rounded-2xl (16px) minus the 4px gap gives the inner rounded-xl (12px).
 */
export function Frame({ header, children, className, headerClassName, innerClassName }: Props) {
  return (
    <div className={cn("flex flex-col rounded-2xl bg-muted p-1", className)}>
      {header && <div className={cn("px-3 py-2", headerClassName)}>{header}</div>}
      <div className={cn("min-w-0 rounded-xl border border-border bg-card", innerClassName)}>{children}</div>
    </div>
  );
}

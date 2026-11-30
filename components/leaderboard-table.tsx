"use client";

import { useWindowVirtualizer } from "@tanstack/react-virtual";
import { Info } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Avatar } from "@/components/avatar";
import { Frame } from "@/components/frame";
import { RankBadge } from "@/components/rank-badge";
import { Tooltip } from "@/components/motion/tooltip";
import type { BoardRow, SortKey } from "@/lib/db";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

const GRID =
  "grid grid-cols-[1.75rem_minmax(0,1fr)_3.5rem_3.75rem] items-center gap-2 px-3 sm:grid-cols-[2rem_minmax(0,1fr)_4rem_4.5rem] sm:gap-3 sm:px-4";

/** Row height in px, border included. Must match the li's h-11. */
const ROW_HEIGHT = 44;

/** Fired by the stats card to scroll the board to your row. */
export const JUMP_TO_ME_EVENT = "prboard:jump-to-me";

type Props = { rows: BoardRow[]; sort: SortKey; meId: number | null };

export function LeaderboardTable({ rows, sort, meId }: Props) {
  const listRef = useRef<HTMLOListElement>(null);
  const [scrollMargin, setScrollMargin] = useState(0);

  // The list's distance from the top of the page. It moves when content above
  // it changes height (the stats card on phones, an error banner).
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const measure = () => setScrollMargin(el.getBoundingClientRect().top + window.scrollY);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, []);

  const virtualizer = useWindowVirtualizer({
    count: rows.length,
    estimateSize: () => ROW_HEIGHT,
    overscan: 12,
    scrollMargin,
    // Server render and first client render show the top rows before the window is measured.
    initialRect: { width: 0, height: 900 },
  });

  const meIndex = meId === null ? -1 : rows.findIndex((r) => r.id === meId);

  useEffect(() => {
    if (meIndex < 0) return;
    const jump = () => virtualizer.scrollToIndex(meIndex, { align: "center", behavior: "smooth" });
    window.addEventListener(JUMP_TO_ME_EVENT, jump);
    return () => window.removeEventListener(JUMP_TO_ME_EVENT, jump);
  }, [meIndex, virtualizer]);

  return (
    <Frame
      // Header columns sit in the gray band; 1px extra inset lines them up with rows inside the inner border.
      headerClassName="p-0 px-px"
      innerClassName="overflow-hidden"
      header={
        <div className={cn(GRID, "h-8 text-xs text-muted-foreground")}>
          <span className="w-6 text-center">#</span>
          <span>Developer</span>
          <span className={cn("text-right", sort === "total" && "font-medium text-foreground")}>All</span>
          <span
            className={cn("flex items-center justify-end gap-1", sort === "external" && "font-medium text-foreground")}
          >
            Others&apos;
            <Tooltip content="Merged in repos the developer doesn't own">
              <button type="button" aria-label="What counts as others' repos" className="rounded-full text-muted-foreground">
                <Info className="size-3" aria-hidden="true" />
              </button>
            </Tooltip>
          </span>
        </div>
      }
    >

      {rows.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">No one on the board yet.</p>
      ) : (
        <ol ref={listRef} className="relative" style={{ height: virtualizer.getTotalSize() }}>
          {virtualizer.getVirtualItems().map((item) => {
            const row = rows[item.index];
            const me = row.id === meId;
            return (
              <li
                key={row.id}
                aria-setsize={rows.length}
                aria-posinset={item.index + 1}
                className={cn(
                  "absolute inset-x-0 top-0 h-11 border-b border-border",
                  item.index === rows.length - 1 && "border-b-0",
                )}
                style={{ transform: `translateY(${item.start - scrollMargin}px)` }}
              >
                <a
                  href={`https://github.com/${row.login}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-current={me ? "true" : undefined}
                  className={cn(
                    GRID,
                    "h-full text-sm transition-colors duration-150 hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none",
                    me && "bg-primary/8 hover:bg-primary/12",
                  )}
                >
                  <RankBadge rank={row.rank} />
                  <span className="flex min-w-0 items-center gap-2.5">
                    <Avatar
                      src={`${row.avatar_url}${row.avatar_url.includes("?") ? "&" : "?"}s=48`}
                      name={row.name ?? row.login}
                      className="size-6"
                    />
                    <span className="truncate font-medium">{row.name ?? row.login}</span>
                    {row.name && (
                      <span className="hidden min-w-0 truncate text-xs text-muted-foreground sm:inline">@{row.login}</span>
                    )}
                    {me && (
                      <span className="shrink-0 rounded-full bg-primary/12 px-1.5 py-px text-[11px] font-medium text-primary">
                        You
                      </span>
                    )}
                  </span>
                  <span className={cn("text-right tabular-nums", sort === "total" ? "font-medium" : "text-muted-foreground")}>
                    {formatCount(row.total)}
                  </span>
                  <span
                    className={cn("text-right tabular-nums", sort === "external" ? "font-medium" : "text-muted-foreground")}
                  >
                    {formatCount(row.external)}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      )}
    </Frame>
  );
}

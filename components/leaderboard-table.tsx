import { Info } from "lucide-react";
import { Tooltip } from "@/components/motion/tooltip";
import type { BoardRow, SortKey } from "@/lib/db";
import { formatCount } from "@/lib/format";
import { cn } from "@/lib/utils";

const GRID = "grid grid-cols-[2rem_minmax(0,1fr)_4rem_4.5rem] items-center gap-3 px-4";

type Props = { rows: BoardRow[]; sort: SortKey; meId: number | null };

export function LeaderboardTable({ rows, sort, meId }: Props) {
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <div className={cn(GRID, "h-9 border-b border-border text-xs text-muted-foreground")}>
        <span>#</span>
        <span>Developer</span>
        <span className={cn("text-right", sort === "total" && "font-medium text-foreground")}>All</span>
        <span className={cn("flex items-center justify-end gap-1", sort === "external" && "font-medium text-foreground")}>
          Others&apos;
          <Tooltip content="Merged in repos the developer doesn't own">
            <button type="button" aria-label="What counts as others' repos" className="rounded-full text-muted-foreground">
              <Info className="size-3" aria-hidden="true" />
            </button>
          </Tooltip>
        </span>
      </div>

      {rows.length === 0 ? (
        <p className="px-4 py-10 text-center text-sm text-muted-foreground">
          No one on the board for this year yet.
        </p>
      ) : (
        <ol>
          {rows.map((row) => {
            const me = row.id === meId;
            return (
              <li key={row.id} className="border-b border-border last:border-b-0">
                <a
                  href={`https://github.com/${row.login}`}
                  target="_blank"
                  rel="noreferrer"
                  aria-current={me ? "true" : undefined}
                  className={cn(
                    GRID,
                    "h-12 text-sm transition-colors duration-150 hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none",
                    me && "bg-primary/8 hover:bg-primary/12",
                  )}
                >
                  <span className={cn("tabular-nums text-muted-foreground", row.rank <= 3 && "font-semibold text-primary")}>
                    {row.rank}
                  </span>
                  <span className="flex min-w-0 items-center gap-2.5">
                    <img
                      src={`${row.avatar_url}${row.avatar_url.includes("?") ? "&" : "?"}s=56`}
                      alt=""
                      loading="lazy"
                      className="size-7 shrink-0 rounded-full bg-muted"
                    />
                    <span className="flex min-w-0 flex-col leading-tight">
                      <span className="truncate font-medium">
                        {row.name ?? row.login}
                        {me && <span className="ml-1.5 text-xs font-normal text-primary">you</span>}
                      </span>
                      {row.name && <span className="truncate text-xs text-muted-foreground">@{row.login}</span>}
                    </span>
                  </span>
                  <span className={cn("text-right tabular-nums", sort === "total" ? "font-semibold" : "text-muted-foreground")}>
                    {formatCount(row.total)}
                  </span>
                  <span
                    className={cn("text-right tabular-nums", sort === "external" ? "font-semibold" : "text-muted-foreground")}
                  >
                    {formatCount(row.external)}
                  </span>
                </a>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}

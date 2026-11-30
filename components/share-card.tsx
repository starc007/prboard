import { GitMerge } from "lucide-react";
import { forwardRef } from "react";
import type { Counts } from "@/lib/db";
import { formatCount } from "@/lib/format";

/** X large image card size. Exported at 2x. */
export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 630;

export type ShareCardData = {
  login: string;
  name: string | null;
  avatarUrl: string;
  year: number;
  /** "Public PRs", "All PRs" or "Private PRs". */
  scopeLabel: string;
  total: number;
  external: number;
  rank: number;
  boardSize: number;
  months: Counts[];
  host: string;
};

const MONTH_INITIALS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"];

/**
 * The image people download and post. Plain markup with inline sizes and no
 * animation, so the PNG export captures exactly what is on screen. Colors come
 * from the theme, so the card follows light or dark mode.
 */
export const ShareCard = forwardRef<HTMLDivElement, { data: ShareCardData }>(function ShareCard({ data }, ref) {
  const max = Math.max(1, ...data.months.map((m) => m.total));

  return (
    <div
      ref={ref}
      style={{ width: CARD_WIDTH, height: CARD_HEIGHT }}
      className="flex flex-col justify-between bg-background p-16 font-sans text-foreground"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 text-2xl font-semibold tracking-tight">
          <span className="flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <GitMerge className="size-5" aria-hidden="true" />
          </span>
          prboard
        </div>
        <div className="rounded-full bg-muted px-5 py-2 text-xl font-medium text-muted-foreground">
          {data.year} · {data.scopeLabel}
        </div>
      </div>

      <div className="flex items-end justify-between gap-16">
        <div className="flex min-w-0 flex-col gap-8">
          <div className="flex items-center gap-4">
            {/* crossOrigin lets the PNG export read the GitHub avatar. */}
            <img
              src={`${data.avatarUrl}${data.avatarUrl.includes("?") ? "&" : "?"}s=160`}
              crossOrigin="anonymous"
              alt=""
              className="size-16 shrink-0 rounded-full bg-muted"
            />
            <div className="flex min-w-0 flex-col">
              <span className="truncate text-3xl font-medium tracking-tight">{data.name ?? data.login}</span>
              <span className="text-xl text-muted-foreground">@{data.login}</span>
            </div>
          </div>

          <div className="flex flex-col">
            <span className="text-[128px] leading-none font-medium tracking-tighter tabular-nums">
              {formatCount(data.total)}
            </span>
            <span className="mt-3 text-2xl text-muted-foreground">merged pull requests</span>
          </div>

          <div className="flex items-center gap-3 text-xl">
            <span className="rounded-full bg-primary px-4 py-1.5 font-medium text-primary-foreground tabular-nums">
              #{formatCount(data.rank)} of {formatCount(data.boardSize)}
            </span>
            <span className="rounded-full bg-muted px-4 py-1.5 text-muted-foreground tabular-nums">
              {formatCount(data.external)} in others&apos; repos
            </span>
          </div>
        </div>

        <div className="flex h-[300px] w-[420px] shrink-0 items-end gap-2.5">
          {data.months.map((m, i) => {
            const own = m.total - m.external;
            return (
              <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
                <div className="flex w-full flex-col justify-end overflow-hidden rounded-md" style={{ height: `${(m.total / max) * 260}px` }}>
                  <div style={{ flex: own, background: "var(--series-own)" }} />
                  <div style={{ flex: m.external, background: "var(--series-external)" }} />
                </div>
                <span className="text-base text-muted-foreground">{MONTH_INITIALS[i]}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="flex items-center justify-between text-lg text-muted-foreground">
        <span>Who shipped the most PRs in {data.year}?</span>
        <span className="font-medium text-foreground">{data.host}</span>
      </div>
    </div>
  );
});

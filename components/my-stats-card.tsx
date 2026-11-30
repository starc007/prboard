"use client";

import { Crosshair, RefreshCw } from "lucide-react";
import { JUMP_TO_ME_EVENT } from "@/components/leaderboard-table";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MonthlyChart } from "@/components/monthly-chart";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Button } from "@/components/motion/button/base";
import { Card } from "@/components/motion/card";
import { Tooltip } from "@/components/motion/tooltip";
import { SignInButton } from "@/components/sign-in-button";
import type { MyStats, SortKey, Visibility } from "@/lib/db";
import { formatCount, timeAgo } from "@/lib/format";
import { BOARD_LIMIT } from "@/lib/params";
import { cn } from "@/lib/utils";

/** Counts older than this sync again when the page opens. */
const STALE_MS = 6 * 60 * 60 * 1000;

type Status = "idle" | "syncing" | "error" | "signed-out";
type Props = {
  stats: MyStats | null;
  year: number;
  sort: SortKey;
  visibility: Visibility;
  lastSync: number | null;
  /** Developers on the board this year, for "#4 of 9". */
  boardSize: number;
};

const VISIBILITY_LABEL: Record<Visibility, string> = { all: "", public: "Public", private: "Private" };

export function MyStatsCard({ stats, year, sort, visibility, lastSync, boardSize }: Props) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("idle");
  const started = useRef(false);

  const sync = useCallback(async () => {
    setStatus("syncing");
    try {
      const res = await fetch("/api/refresh", { method: "POST" });
      if (res.status === 401) return setStatus("signed-out");
      if (!res.ok) return setStatus("error");
      router.refresh();
      setStatus("idle");
    } catch {
      setStatus("error");
    }
  }, [router]);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    if (!lastSync || Date.now() - lastSync > STALE_MS) void sync();
  }, [lastSync, sync]);

  if (status === "signed-out") {
    return (
      <Card size="compact" className="items-center px-4 text-center text-sm">
        <p className="text-muted-foreground">GitHub access expired. Connect again to update your counts.</p>
        <SignInButton label="Reconnect GitHub" />
      </Card>
    );
  }

  // First sync: hold the card's final height so the board below doesn't jump.
  if (!stats) {
    return (
      <Card size="compact" className="h-[409px] items-center justify-center px-4 text-center text-sm">
        {status === "error" ? (
          <>
            <p className="text-muted-foreground">Couldn&apos;t reach GitHub.</p>
            <Button size="sm" variant="secondary" onClick={sync}>
              Try again
            </Button>
          </>
        ) : (
          <>
            <RefreshCw className="size-4 text-muted-foreground motion-safe:animate-spin" aria-hidden="true" />
            <p className="text-muted-foreground" aria-live="polite">
              Counting your merged PRs. This takes about 10 seconds.
            </p>
          </>
        )}
      </Card>
    );
  }

  const syncing = status === "syncing";

  return (
    <Card size="compact" className="gap-4 px-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col">
          <h2 className="truncate text-sm font-medium">
            Your {year}
            {visibility !== "all" && <span className="text-muted-foreground"> · {VISIBILITY_LABEL[visibility]}</span>}
          </h2>
          <span className="text-xs text-muted-foreground" aria-live="polite" suppressHydrationWarning>
            {syncing ? "Updating" : status === "error" ? "Update failed" : `Updated ${timeAgo(stats.updatedAt)}`}
          </span>
        </div>
        <Tooltip content="Refresh counts">
          <Button size="icon" variant="ghost" aria-label="Refresh counts" onClick={sync} disabled={syncing}>
            <RefreshCw className={cn("size-3.5", syncing && "motion-safe:animate-spin")} aria-hidden="true" />
          </Button>
        </Tooltip>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl font-medium tracking-tight tabular-nums">#{formatCount(stats.rank)}</span>
          {boardSize > 0 && <span className="text-sm text-muted-foreground">of {formatCount(boardSize)}</span>}
        </div>
        {stats.rank <= BOARD_LIMIT && (
          <Button size="sm" variant="outline" onClick={() => window.dispatchEvent(new Event(JUMP_TO_ME_EVENT))}>
            <Crosshair className="size-3.5" aria-hidden="true" />
            Find me
          </Button>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3">
        <Stat label="All PRs" active={sort === "total"} value={stats.total} />
        <Stat label="Others' repos" active={sort === "external"} value={stats.external} />
      </dl>

      <MonthlyChart months={stats.months} />
    </Card>
  );
}

function Stat({ label, value, active }: { label: string; value: number; active: boolean }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("text-lg font-medium tracking-tight tabular-nums", active && "text-primary")}>
        <AnimatedNumber value={value} format={formatCount} />
      </dd>
    </div>
  );
}

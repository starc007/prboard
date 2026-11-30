"use client";

import { RefreshCw } from "lucide-react";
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
import { cn } from "@/lib/utils";

/** Counts older than this sync again when the page opens. */
const STALE_MS = 6 * 60 * 60 * 1000;

type Status = "idle" | "syncing" | "error" | "signed-out";
type Props = { stats: MyStats | null; year: number; sort: SortKey; visibility: Visibility; lastSync: number | null };

const VISIBILITY_LABEL: Record<Visibility, string> = { all: "", public: "public repos", private: "private repos" };

export function MyStatsCard({ stats, year, sort, visibility, lastSync }: Props) {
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
      <Card size="compact" className="h-[372px] items-center justify-center px-4 text-center text-sm">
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
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium">
          Your {year}
          {visibility !== "all" && <span className="text-muted-foreground"> in {VISIBILITY_LABEL[visibility]}</span>}
        </h2>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <span aria-live="polite" suppressHydrationWarning>
            {syncing ? "Updating" : status === "error" ? "Update failed" : `Updated ${timeAgo(stats.updatedAt)}`}
          </span>
          <Tooltip content="Refresh counts">
            <Button size="icon" variant="ghost" aria-label="Refresh counts" onClick={sync} disabled={syncing}>
              <RefreshCw className={cn("size-3.5", syncing && "motion-safe:animate-spin")} aria-hidden="true" />
            </Button>
          </Tooltip>
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-3">
        <Stat label="Rank" value={`#${stats.rank}`} />
        <Stat label="All PRs" active={sort === "total"}>
          <AnimatedNumber value={stats.total} format={formatCount} />
        </Stat>
        <Stat label="Others' repos" active={sort === "external"}>
          <AnimatedNumber value={stats.external} format={formatCount} />
        </Stat>
      </dl>

      <MonthlyChart months={stats.months} />
    </Card>
  );
}

function Stat({
  label,
  value,
  active,
  children,
}: {
  label: string;
  value?: string;
  active?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn("text-2xl font-semibold tracking-tight tabular-nums", active && "text-primary")}>
        {value ?? children}
      </dd>
    </div>
  );
}

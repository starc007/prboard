"use client";

import { Crosshair, Lock, RefreshCw } from "lucide-react";
import { JUMP_TO_ME_EVENT } from "@/components/leaderboard-table";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { MonthlyChart } from "@/components/monthly-chart";
import { AnimatedNumber } from "@/components/motion/animated-number";
import { Button, ButtonLink } from "@/components/motion/button/base";
import { Frame } from "@/components/frame";
import { Tooltip } from "@/components/motion/tooltip";
import { ShareDialog } from "@/components/share-dialog";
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
  /** Developers ranked under the current filter, for "#4 of 9". */
  boardSize: number;
  /** The user opted in to counting private repos. */
  includePrivate: boolean;
  /** For the share card. */
  profile: { login: string; name: string | null; avatarUrl: string };
};

const VISIBILITY_LABEL: Record<Visibility, string> = { all: "All", public: "Public", private: "Private" };

export function MyStatsCard({
  stats,
  year,
  sort,
  visibility,
  lastSync,
  boardSize,
  includePrivate,
  profile,
}: Props) {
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

  const title = (
    <h2 className="truncate text-sm font-medium">
      Your {year}
<span className="text-muted-foreground"> · {VISIBILITY_LABEL[visibility]}</span>
    </h2>
  );

  if (status === "signed-out") {
    return (
      <Frame header={title} innerClassName="flex flex-col items-center gap-3 p-4 text-center text-sm">
        <p className="text-muted-foreground">GitHub access expired. Connect again to update your counts.</p>
        <SignInButton label="Reconnect GitHub" />
      </Frame>
    );
  }

  // First sync: hold the card's final height so nothing below it jumps.
  if (!stats) {
    return (
      <Frame
        header={title}
        innerClassName="flex h-[406px] flex-col items-center justify-center gap-3 p-4 text-center text-sm"
      >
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
      </Frame>
    );
  }

  const syncing = status === "syncing";
  // All and Private only rank people who include private repos.
  const ranked = visibility === "public" || includePrivate;

  async function turnOffPrivate() {
    setStatus("syncing");
    const res = await fetch("/api/private", { method: "DELETE" }).catch(() => null);
    if (!res?.ok) return setStatus("error");
    // The server dropped the private counts and marked them stale; resync to rebuild the months.
    await sync();
  }

  return (
    <Frame
      header={
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-baseline gap-2">
            {title}
            <span className="shrink-0 text-xs text-muted-foreground" aria-live="polite" suppressHydrationWarning>
              {syncing ? "Updating" : status === "error" ? "Update failed" : timeAgo(stats.updatedAt)}
            </span>
          </div>
          <Tooltip content="Refresh counts">
            <Button
              size="icon"
              variant="ghost"
              aria-label="Refresh counts"
              onClick={sync}
              disabled={syncing}
              className="-my-1.5 -mr-1.5 size-7"
            >
              <RefreshCw className={cn("size-3.5", syncing && "motion-safe:animate-spin")} aria-hidden="true" />
            </Button>
          </Tooltip>
        </div>
      }
      innerClassName="flex flex-col gap-4 p-4"
    >
      {ranked ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-medium tracking-tight tabular-nums">#{formatCount(stats.rank)}</span>
              {boardSize > 0 && <span className="text-sm text-muted-foreground">of {formatCount(boardSize)}</span>}
            </div>
            <div className="flex items-center gap-1.5">
              {stats.rank <= BOARD_LIMIT && (
                <Tooltip content="Find me on the board">
                  <Button
                    size="icon"
                    variant="outline"
                    aria-label="Find me on the board"
                    onClick={() => window.dispatchEvent(new Event(JUMP_TO_ME_EVENT))}
                  >
                    <Crosshair className="size-3.5" aria-hidden="true" />
                  </Button>
                </Tooltip>
              )}
              <ShareDialog
                data={{
                  ...profile,
                  year,
                  scopeLabel: `${VISIBILITY_LABEL[visibility]} PRs`,
                  total: stats.total,
                  external: stats.external,
                  rank: stats.rank,
                  boardSize,
                  months: stats.months,
                }}
              />
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 border-t border-border pt-3">
            <Stat label="All PRs" active={sort === "total"} value={stats.total} />
            <Stat label="Others' repos" active={sort === "external"} value={stats.external} />
          </dl>

          <MonthlyChart months={stats.months} />
        </>
      ) : (
        <div className="flex flex-col items-start gap-3 py-2 text-sm">
          <p className="text-muted-foreground">
            This view only ranks developers who include private repos. You&apos;re ranked on public PRs.
          </p>
          <ButtonLink href="/api/auth/github?private=1" size="sm" variant="primary">
            <Lock className="size-3.5" aria-hidden="true" />
            Include private repos
          </ButtonLink>
        </div>
      )}

      <PrivateRow includePrivate={includePrivate} onTurnOff={turnOffPrivate} busy={syncing} />
    </Frame>
  );
}

function PrivateRow({
  includePrivate,
  onTurnOff,
  busy,
}: {
  includePrivate: boolean;
  onTurnOff: () => void;
  busy: boolean;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border pt-3 text-xs">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        <Lock className="size-3" aria-hidden="true" />
        Private repos {includePrivate ? "included" : "not included"}
      </span>
      {includePrivate ? (
        <Button size="sm" variant="ghost" className="-my-1 -mr-2 h-7 px-2.5" onClick={onTurnOff} disabled={busy}>
          Turn off
        </Button>
      ) : (
        <ButtonLink href="/api/auth/github?private=1" size="sm" variant="ghost" className="-my-1 -mr-2 h-7 px-2.5">
          Include
        </ButtonLink>
      )}
    </div>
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

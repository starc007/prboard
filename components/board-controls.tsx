"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/motion/tabs";
import type { SortKey, Visibility } from "@/lib/db";

type Props = { sort: SortKey; visibility: Visibility };

/** Same gray as the card frames, so the track shows on the light page. Compact: 28px tall. */
const TRACK = "gap-0.5 bg-muted p-0.5";
const TAB = "px-2.5 py-1 text-xs";

export function BoardControls({ sort, visibility }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  // Local state moves the indicators at once while the server renders the new board.
  const [s, setS] = useState<SortKey>(sort);
  const [v, setV] = useState<Visibility>(visibility);

  function go(nextSort: SortKey, nextVisibility: Visibility) {
    setS(nextSort);
    setV(nextVisibility);
    const params = new URLSearchParams();
    if (nextVisibility !== "public") params.set("repos", nextVisibility);
    if (nextSort !== "total") params.set("sort", nextSort);
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Tabs value={v} onValueChange={(next) => go(s, next as Visibility)} variant="pill">
        <TabsList aria-label="Repo visibility" className={TRACK}>
          <TabsTrigger value="public" className={TAB}>
            Public
          </TabsTrigger>
          <TabsTrigger value="all" className={TAB}>
            All
          </TabsTrigger>
          <TabsTrigger value="private" className={TAB}>
            Private
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <Tabs value={s} onValueChange={(next) => go(next as SortKey, v)} variant="pill">
        <TabsList aria-label="Rank by" className={TRACK}>
          <TabsTrigger value="total" className={TAB}>
            All PRs
          </TabsTrigger>
          <TabsTrigger value="external" className={TAB}>
            Others&apos; repos
          </TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}

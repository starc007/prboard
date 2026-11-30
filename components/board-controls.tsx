"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/motion/tabs";
import type { SortKey, Visibility } from "@/lib/db";

type Props = { sort: SortKey; visibility: Visibility };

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
    if (nextVisibility !== "all") params.set("repos", nextVisibility);
    if (nextSort !== "total") params.set("sort", nextSort);
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Tabs value={v} onValueChange={(next) => go(s, next as Visibility)} variant="pill">
        <TabsList aria-label="Repo visibility">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="public">Public</TabsTrigger>
          <TabsTrigger value="private">Private</TabsTrigger>
        </TabsList>
      </Tabs>
      <Tabs value={s} onValueChange={(next) => go(next as SortKey, v)} variant="pill">
        <TabsList aria-label="Rank by">
          <TabsTrigger value="total">All PRs</TabsTrigger>
          <TabsTrigger value="external">Others&apos; repos</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}

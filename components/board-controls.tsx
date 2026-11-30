"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/motion/tabs";
import type { SortKey } from "@/lib/db";

type Props = { years: number[]; year: number; sort: SortKey };

export function BoardControls({ years, year, sort }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  // Local state moves the indicator at once while the server renders the new board.
  const [y, setY] = useState(String(year));
  const [s, setS] = useState<SortKey>(sort);

  function go(nextYear: string, nextSort: SortKey) {
    setY(nextYear);
    setS(nextSort);
    const params = new URLSearchParams();
    if (nextYear !== String(years[0])) params.set("year", nextYear);
    if (nextSort !== "total") params.set("sort", nextSort);
    const qs = params.toString();
    startTransition(() => router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Tabs value={y} onValueChange={(v) => go(v, s)} variant="pill">
        <TabsList aria-label="Year">
          {years.map((yr) => (
            <TabsTrigger key={yr} value={String(yr)}>
              {yr}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
      <Tabs value={s} onValueChange={(v) => go(y, v as SortKey)} variant="pill">
        <TabsList aria-label="Rank by">
          <TabsTrigger value="total">All PRs</TabsTrigger>
          <TabsTrigger value="external">Others&apos; repos</TabsTrigger>
        </TabsList>
      </Tabs>
    </div>
  );
}

"use client";

import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Tabs, TabsList, TabsTrigger } from "@/components/motion/tabs";
import type { SortKey } from "@/lib/db";

export function BoardControls({ sort }: { sort: SortKey }) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();
  // Local state moves the indicator at once while the server renders the new board.
  const [value, setValue] = useState<SortKey>(sort);

  function go(next: SortKey) {
    setValue(next);
    const href = next === "external" ? `${pathname}?sort=external` : pathname;
    startTransition(() => router.push(href, { scroll: false }));
  }

  return (
    <Tabs value={value} onValueChange={(v) => go(v as SortKey)} variant="pill">
      <TabsList aria-label="Rank by">
        <TabsTrigger value="total">All PRs</TabsTrigger>
        <TabsTrigger value="external">Others&apos; repos</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

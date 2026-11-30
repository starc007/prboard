import { cn } from "@/lib/utils";

const MEDAL: Record<number, string> = {
  1: "bg-gold/25 text-gold ring-1 ring-inset ring-gold/60",
  2: "bg-silver/25 text-silver ring-1 ring-inset ring-silver/60",
  3: "bg-bronze/25 text-bronze ring-1 ring-inset ring-bronze/60",
};

/** Gold, silver and bronze chips for the top 3, a plain number after that. Same box either way so ranks line up. */
export function RankBadge({ rank }: { rank: number }) {
  return (
    <span
      className={cn(
        "flex h-6 min-w-6 items-center justify-center justify-self-start rounded-full px-1 text-xs tabular-nums",
        MEDAL[rank] ? cn("font-semibold", MEDAL[rank]) : "text-muted-foreground",
      )}
    >
      {rank}
    </span>
  );
}

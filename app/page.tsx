import { BoardControls } from "@/components/board-controls";
import { LeaderboardTable } from "@/components/leaderboard-table";
import { MyStatsCard } from "@/components/my-stats-card";
import { JoinCard } from "@/components/join-card";
import { SiteHeader } from "@/components/site-header";
import { getBoard, getLastSync, getMyStats, getUserCount } from "@/lib/db";
import { formatCount } from "@/lib/format";
import { getCurrentUser } from "@/lib/session";
import { currentYear, parseSort, parseVisibility } from "@/lib/params";

const ERRORS: Record<string, string> = {
  state: "Sign in expired or was started in another tab. Try again.",
  github: "GitHub sign in failed. Try again.",
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function Home({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const year = currentYear();
  const sort = parseSort(params.sort);
  const visibility = parseVisibility(params.repos);
  const error = typeof params.error === "string" ? ERRORS[params.error] : undefined;

  const user = await getCurrentUser();
  const [rows, count, myStats, lastSync] = await Promise.all([
    getBoard(year, sort, visibility),
    getUserCount(year),
    user ? getMyStats(user.id, year, sort, visibility) : null,
    user ? getLastSync(user.id) : null,
  ]);

  return (
    <div className="mx-auto flex min-h-dvh max-w-5xl flex-col px-4">
      <SiteHeader user={user} />

      {/* Phones: intro, your card, board. Desktop: board on the left, your card sticky on the right. */}
      <main className="grid flex-1 grid-cols-1 content-start gap-5 pb-12 pt-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:grid-rows-[auto_1fr] lg:gap-x-8">
        <section className="flex flex-col gap-1 lg:col-start-1">
          <h1 className="text-xl font-medium tracking-tight text-balance">Who shipped the most PRs in {year}?</h1>
          <p className="text-sm text-muted-foreground">
            Merged pull requests, public and private.{" "}
            {count > 0 && `${formatCount(count)} ${count === 1 ? "developer" : "developers"} on the board.`}
          </p>
          {error && (
            <p role="alert" className="mt-2 rounded-2xl border border-destructive/30 px-4 py-2.5 text-sm text-destructive">
              {error}
            </p>
          )}
        </section>

        <aside className="lg:sticky lg:top-6 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-start">
          {user ? (
            <MyStatsCard
              stats={myStats}
              year={year}
              sort={sort}
              visibility={visibility}
              lastSync={lastSync}
              boardSize={count}
            />
          ) : (
            <JoinCard />
          )}
        </aside>

        <section className="flex min-w-0 flex-col gap-3 lg:col-start-1 lg:self-start" aria-label="Leaderboard">
          <BoardControls sort={sort} visibility={visibility} />
          <LeaderboardTable rows={rows} sort={sort} meId={user?.id ?? null} />
          <p className="text-xs text-muted-foreground">
            Only counts are stored, never repo names or code. Yours update when you visit.
          </p>
        </section>
      </main>
    </div>
  );
}

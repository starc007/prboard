import { BoardControls } from "@/components/board-controls";
import { LeaderboardTable } from "@/components/leaderboard-table";
import { MyStatsCard } from "@/components/my-stats-card";
import { SignInButton } from "@/components/sign-in-button";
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
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-4">
      <SiteHeader user={user} />

      <main className="flex flex-1 flex-col gap-6 pb-16 pt-8">
        <section className="flex flex-col gap-2">
          <h1 className="text-2xl font-medium tracking-tight text-balance">Who shipped the most PRs in {year}?</h1>
          <p className="text-sm text-muted-foreground">
            Merged pull requests in public and private repos.{" "}
            {count > 0 && `${formatCount(count)} ${count === 1 ? "developer" : "developers"} on the board.`}
          </p>
          {!user && (
            <div className="pt-2">
              <SignInButton size="md" label="Connect GitHub to join" />
            </div>
          )}
        </section>

        {error && (
          <p role="alert" className="rounded-2xl border border-destructive/30 px-4 py-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {user && (
          <MyStatsCard stats={myStats} year={year} sort={sort} visibility={visibility} lastSync={lastSync} />
        )}

        <section className="flex flex-col gap-3" aria-label="Leaderboard">
          <BoardControls sort={sort} visibility={visibility} />
          <LeaderboardTable rows={rows} sort={sort} meId={user?.id ?? null} />
        </section>
      </main>

      <footer className="pb-8 text-xs text-muted-foreground">
        Counts PRs merged in {year}, public and private. Only counts are stored, never repo names or code.
        Yours update when you visit.
      </footer>
    </div>
  );
}

import { encryptToken } from "@/lib/crypto";
import type { GitHubUser } from "@/lib/github";
import { BOARD_LIMIT } from "@/lib/params";
import { getDB } from "@/lib/schema";

/** Raw counts from GitHub. Private = total - public. */
export type MonthStat = { total: number; external: number; publicTotal: number; publicExternal: number };
export type YearStat = {
  year: number;
  total: number;
  external: number;
  publicTotal: number;
  publicExternal: number;
  months: MonthStat[];
};

export type SortKey = "total" | "external";
export type Visibility = "all" | "public" | "private";

/** Counts for one visibility filter. */
export type Counts = { total: number; external: number };

/** `access_token` is encrypted; read it with decryptToken. */
export type User = { id: number; login: string; name: string | null; avatar_url: string; access_token: string };

export type BoardRow = Counts & {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  rank: number;
};

export type MyStats = Counts & {
  year: number;
  months: Counts[];
  updatedAt: number;
  rank: number;
};

/** SQL for each count under a visibility filter. Fixed strings, never user input. */
const COLUMNS: Record<Visibility, Record<SortKey, string>> = {
  all: { total: "s.total", external: "s.external" },
  public: { total: "s.public_total", external: "s.public_external" },
  private: { total: "(s.total - s.public_total)", external: "(s.external - s.public_external)" },
};

export function pickCounts(m: MonthStat, visibility: Visibility): Counts {
  if (visibility === "public") return { total: m.publicTotal, external: m.publicExternal };
  if (visibility === "private") return { total: m.total - m.publicTotal, external: m.external - m.publicExternal };
  return { total: m.total, external: m.external };
}

export async function upsertUser(gh: GitHubUser, token: string) {
  const db = await getDB();
  await db
    .prepare(
      `INSERT INTO users (id, login, name, avatar_url, access_token, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, ?6)
       ON CONFLICT(id) DO UPDATE SET login = ?2, name = ?3, avatar_url = ?4, access_token = ?5`,
    )
    .bind(gh.id, gh.login, gh.name, gh.avatar_url, await encryptToken(token), Date.now())
    .run();
}

export async function saveStats(userId: number, stats: YearStat[]) {
  const db = await getDB();
  const now = Date.now();
  const stmt = db.prepare(
    `INSERT INTO stats (user_id, year, total, external, public_total, public_external, months, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
     ON CONFLICT(user_id, year) DO UPDATE SET
       total = ?3, external = ?4, public_total = ?5, public_external = ?6, months = ?7, updated_at = ?8`,
  );
  await db.batch(
    stats.map((s) =>
      stmt.bind(userId, s.year, s.total, s.external, s.publicTotal, s.publicExternal, JSON.stringify(s.months), now),
    ),
  );
}

/** Top BOARD_LIMIT for a year. Ties share a rank (1, 2, 2, 4). */
export async function getBoard(year: number, sort: SortKey, visibility: Visibility): Promise<BoardRow[]> {
  const db = await getDB();
  const cols = COLUMNS[visibility];
  const other: SortKey = sort === "total" ? "external" : "total";
  const { results } = await db
    .prepare(
      `SELECT u.id, u.login, u.name, u.avatar_url, ${cols.total} AS total, ${cols.external} AS external
       FROM stats s JOIN users u ON u.id = s.user_id
       WHERE s.year = ?1
       ORDER BY ${cols[sort]} DESC, ${cols[other]} DESC, u.login ASC
       LIMIT ?2`,
    )
    .bind(year, BOARD_LIMIT)
    .all<Omit<BoardRow, "rank">>();

  let rank = 0;
  return results.map((row, i) => {
    if (i === 0 || row[sort] !== results[i - 1][sort]) rank = i + 1;
    return { ...row, rank };
  });
}

export async function getMyStats(
  userId: number,
  year: number,
  sort: SortKey,
  visibility: Visibility,
): Promise<MyStats | null> {
  const db = await getDB();
  const col = COLUMNS[visibility][sort];
  const row = await db
    .prepare(
      `SELECT s.months, s.updated_at,
         (SELECT COUNT(*) + 1 FROM stats s2 WHERE s2.year = s.year AND ${col.replaceAll("s.", "s2.")} > ${col}) AS rank
       FROM stats s WHERE s.user_id = ?1 AND s.year = ?2`,
    )
    .bind(userId, year)
    .first<{ months: string; updated_at: number; rank: number }>();
  if (!row) return null;

  const raw: Partial<MonthStat>[] = JSON.parse(row.months);
  // Rows saved before the public split have no public counts yet; treat them as 0 until the next sync.
  const months = raw.map((m) =>
    pickCounts(
      { total: m.total ?? 0, external: m.external ?? 0, publicTotal: m.publicTotal ?? 0, publicExternal: m.publicExternal ?? 0 },
      visibility,
    ),
  );
  return {
    year,
    total: months.reduce((s, m) => s + m.total, 0),
    external: months.reduce((s, m) => s + m.external, 0),
    months,
    updatedAt: row.updated_at,
    rank: row.rank,
  };
}

export async function getUserCount(year: number) {
  const db = await getDB();
  const row = await db.prepare(`SELECT COUNT(*) AS n FROM stats WHERE year = ?1`).bind(year).first<{ n: number }>();
  return row?.n ?? 0;
}

export async function getLastSync(userId: number) {
  const db = await getDB();
  const row = await db
    .prepare(`SELECT MAX(updated_at) AS t FROM stats WHERE user_id = ?1`)
    .bind(userId)
    .first<{ t: number | null }>();
  return row?.t ?? null;
}

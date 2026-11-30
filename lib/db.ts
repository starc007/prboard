import { encryptToken } from "@/lib/crypto";
import type { GitHubUser } from "@/lib/github";
import { getDB } from "@/lib/schema";

export type MonthStat = { total: number; external: number };
export type YearStat = { year: number; total: number; external: number; months: MonthStat[] };
export type SortKey = "total" | "external";

/** `access_token` is encrypted; read it with decryptToken. */
export type User = { id: number; login: string; name: string | null; avatar_url: string; access_token: string };

export type BoardRow = {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string;
  total: number;
  external: number;
  rank: number;
};

export type MyStats = {
  year: number;
  total: number;
  external: number;
  months: MonthStat[];
  updatedAt: number;
  rank: number;
};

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
    `INSERT INTO stats (user_id, year, total, external, months, updated_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6)
     ON CONFLICT(user_id, year) DO UPDATE SET total = ?3, external = ?4, months = ?5, updated_at = ?6`,
  );
  await db.batch(stats.map((s) => stmt.bind(userId, s.year, s.total, s.external, JSON.stringify(s.months), now)));
}

/** Top 100 for a year. Ties share a rank (1, 2, 2, 4). */
export async function getBoard(year: number, sort: SortKey): Promise<BoardRow[]> {
  const db = await getDB();
  const col = sort === "external" ? "external" : "total";
  const other = col === "total" ? "external" : "total";
  const { results } = await db
    .prepare(
      `SELECT u.id, u.login, u.name, u.avatar_url, s.total, s.external
       FROM stats s JOIN users u ON u.id = s.user_id
       WHERE s.year = ?1
       ORDER BY s.${col} DESC, s.${other} DESC, u.login ASC
       LIMIT 100`,
    )
    .bind(year)
    .all<Omit<BoardRow, "rank">>();

  let rank = 0;
  return results.map((row, i) => {
    if (i === 0 || row[col] !== results[i - 1][col]) rank = i + 1;
    return { ...row, rank };
  });
}

export async function getMyStats(userId: number, year: number, sort: SortKey): Promise<MyStats | null> {
  const db = await getDB();
  const col = sort === "external" ? "external" : "total";
  const row = await db
    .prepare(
      `SELECT s.year, s.total, s.external, s.months, s.updated_at,
         (SELECT COUNT(*) + 1 FROM stats o WHERE o.year = s.year AND o.${col} > s.${col}) AS rank
       FROM stats s WHERE s.user_id = ?1 AND s.year = ?2`,
    )
    .bind(userId, year)
    .first<{ year: number; total: number; external: number; months: string; updated_at: number; rank: number }>();
  if (!row) return null;
  return {
    year: row.year,
    total: row.total,
    external: row.external,
    months: JSON.parse(row.months),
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

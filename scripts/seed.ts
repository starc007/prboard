// Fills the local dev database with fake developers so the board has volume.
// Needs `bun run dev` running. Fake users get negative ids, so real GitHub
// users (positive ids) are never touched.
//
//   bun run seed            500 fake developers
//   bun run seed 2000       any count
//   bun run seed --clear    remove all fake developers

const BASE = process.env.DEV_URL ?? "http://localhost:5179";
const API = `${BASE}/cdn-cgi/local/explorer/api/d1/database`;

const FIRST = ["Ava", "Leo", "Mia", "Kai", "Zoe", "Eli", "Noa", "Ren", "Ivy", "Jude", "Omar", "Lena", "Taro", "Sofia", "Anil", "Chen", "Bea", "Hugo", "Nadia", "Raj"];
const LAST = ["Cole", "Frost", "Vale", "Reyes", "Okafor", "Sato", "Lund", "Marsh", "Bose", "Quinn", "Haddad", "Kowalski", "Mehta", "Wei", "Martin"];

// Deterministic so every seed run gives the same board.
let state = 42;
const rand = () => ((state = (state * 1664525 + 1013904223) >>> 0) / 2 ** 32);

async function databaseId() {
  const res = await fetch(API).catch(() => null);
  if (!res?.ok) throw new Error(`Dev server not reachable at ${BASE}. Start it with bun run dev.`);
  const { result } = (await res.json()) as { result: { name: string; uuid: string }[] };
  const db = result.find((d) => d.name === "DB");
  if (!db) throw new Error("No DB binding found. Open the app once so the dev server creates it.");
  return db.uuid;
}

async function sql(id: string, query: string) {
  const res = await fetch(`${API}/${id}/raw`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sql: query }),
  });
  const json = (await res.json()) as { success: boolean; errors?: unknown };
  if (!json.success) throw new Error(`Query failed: ${JSON.stringify(json.errors)}`);
}

const q = (s: string | null) => (s === null ? "NULL" : `'${s.replace(/'/g, "''")}'`);

async function main() {
  const id = await databaseId();
  // Make sure migrations have run before touching tables.
  await fetch(BASE);

  await sql(id, "DELETE FROM stats WHERE user_id < 0");
  await sql(id, "DELETE FROM users WHERE id < 0");
  if (process.argv.includes("--clear")) return console.log("Removed fake developers.");

  const count = Number(process.argv[2] ?? 500);
  const year = new Date().getUTCFullYear();
  const month = new Date().getUTCMonth();
  const now = Date.now();
  const users: string[] = [];
  const stats: string[] = [];

  for (let i = 1; i <= count; i++) {
    const first = FIRST[Math.floor(rand() * FIRST.length)];
    const last = LAST[Math.floor(rand() * LAST.length)];
    const login = `${first}-${last}-${i}`.toLowerCase();
    const name = rand() < 0.2 ? null : `${first} ${last}`;
    // About 40% opt in to private repos, like the real choice at sign in.
    const includePrivate = rand() < 0.4;
    users.push(
      `(${-i}, ${q(login)}, ${q(name)}, ${q(`https://github.com/identicons/${login}.png`)}, 'seed', ${now}, ${includePrivate ? 1 : 0})`,
    );

    // Long tail: a few prolific shippers, most people modest.
    const scale = 2 + Math.pow(rand(), 3) * 140;
    // Without private repos, every counted PR is public.
    const publicShare = includePrivate ? rand() : 1;
    const months = Array.from({ length: 12 }, (_, m) => {
      if (m > month) return { total: 0, external: 0, publicTotal: 0, publicExternal: 0 };
      const total = Math.max(0, Math.round(scale * (0.4 + rand() * 1.2)));
      const external = Math.round(total * rand() * 0.6);
      return {
        total,
        external,
        publicTotal: Math.round(total * publicShare),
        publicExternal: Math.round(external * publicShare),
      };
    });
    const sum = (k: keyof (typeof months)[number]) => months.reduce((s, x) => s + x[k], 0);
    stats.push(
      `(${-i}, ${year}, ${sum("total")}, ${sum("external")}, ${sum("publicTotal")}, ${sum("publicExternal")}, ${q(JSON.stringify(months))}, ${now})`,
    );
  }

  for (let i = 0; i < count; i += 100) {
    await sql(
      id,
      `INSERT INTO users (id, login, name, avatar_url, access_token, created_at, include_private) VALUES ${users.slice(i, i + 100).join(",")}`,
    );
    await sql(
      id,
      `INSERT INTO stats (user_id, year, total, external, public_total, public_external, months, updated_at) VALUES ${stats.slice(i, i + 100).join(",")}`,
    );
  }
  console.log(`Seeded ${count} fake developers.`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});

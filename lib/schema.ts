import { env } from "cloudflare:workers";

// Every file in /migrations, applied in name order, each once. A migration and
// its _migrations row commit in one batch, so a failed one is retried whole.
const files = import.meta.glob<string>("/migrations/*.sql", { query: "?raw", import: "default", eager: true });

const statements = (sql: string) =>
  sql
    .replace(/--.*$/gm, "")
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean);

async function migrate() {
  await env.DB.prepare(`CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at INTEGER NOT NULL)`).run();
  const { results } = await env.DB.prepare(`SELECT name FROM _migrations`).all<{ name: string }>();
  const done = new Set(results.map((r) => r.name));

  for (const path of Object.keys(files).sort()) {
    const name = path.split("/").pop()!;
    if (done.has(name)) continue;
    await env.DB.batch([
      ...statements(files[path]).map((s) => env.DB.prepare(s)),
      env.DB.prepare(`INSERT INTO _migrations (name, applied_at) VALUES (?1, ?2)`).bind(name, Date.now()),
    ]);
  }
}

let ready: Promise<void> | null = null;

/** Applies pending migrations once per isolate, then returns the D1 binding. */
export async function getDB() {
  ready ??= migrate().catch((err) => {
    ready = null;
    throw err;
  });
  await ready;
  return env.DB;
}

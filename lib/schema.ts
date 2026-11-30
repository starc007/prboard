import { env } from "cloudflare:workers";
import schema from "@/migrations/0001_init.sql?raw";

let ready: Promise<unknown> | null = null;

/** Runs the idempotent schema once per isolate, then returns the D1 binding. */
export async function getDB() {
  ready ??= env.DB.batch(
    schema
      .replace(/--.*$/gm, "")
      .split(";")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => env.DB.prepare(s)),
  ).catch((err) => {
    ready = null;
    throw err;
  });
  await ready;
  return env.DB;
}

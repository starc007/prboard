import { cookies } from "next/headers";
import type { User } from "@/lib/db";
import { getDB } from "@/lib/schema";

export const SESSION_COOKIE = "prb_session";
export const STATE_COOKIE = "prb_oauth_state";
/** Set while a login that asked for private repo access is in flight. */
export const PRIVATE_COOKIE = "prb_oauth_private";
const SESSION_DAYS = 30;

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

export function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** Only the hash is stored, so a leaked database can't be used to log in. */
async function hashToken(token: string) {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)));
}

export function cookieOptions(maxAgeSeconds: number, secure: boolean) {
  return { httpOnly: true, secure, sameSite: "lax" as const, path: "/", maxAge: maxAgeSeconds };
}

export async function createSession(userId: number) {
  const token = randomToken();
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const db = await getDB();
  await db
    .prepare(`INSERT INTO sessions (id, user_id, expires_at) VALUES (?1, ?2, ?3)`)
    .bind(await hashToken(token), userId, expiresAt)
    .run();
  return { token, maxAge: SESSION_DAYS * 24 * 60 * 60 };
}

export async function getCurrentUser(): Promise<User | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const db = await getDB();
  const user = await db
    .prepare(
      `SELECT u.id, u.login, u.name, u.avatar_url, u.access_token, u.include_private
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.id = ?1 AND s.expires_at > ?2`,
    )
    .bind(await hashToken(token), Date.now())
    .first<User>();
  return user ?? null;
}

export async function deleteSession(token: string) {
  const db = await getDB();
  await db.prepare(`DELETE FROM sessions WHERE id = ?1`).bind(await hashToken(token)).run();
}

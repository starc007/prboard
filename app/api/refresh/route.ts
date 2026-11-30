import { NextResponse } from "next/server";
import { decryptToken } from "@/lib/crypto";
import { getLastSync, saveStats } from "@/lib/db";
import { GitHubError, fetchStats } from "@/lib/github";
import { getCurrentUser } from "@/lib/session";
import { currentYear } from "@/lib/params";

/** Minimum time between syncs for one user. */
const COOLDOWN_MS = 5 * 60 * 1000;

export async function POST() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const last = await getLastSync(user.id);
  if (last && Date.now() - last < COOLDOWN_MS) {
    return NextResponse.json({ ok: true, skipped: true, updatedAt: last });
  }

  try {
    // A token that no longer decrypts (key rotated) needs a fresh login, same as a revoked one.
    const token = await decryptToken(user.access_token).catch(() => {
      throw new GitHubError(401, "Stored token is unreadable");
    });
    const stats = await fetchStats(token, user.login, [currentYear()], user.include_private === 1);
    await saveStats(user.id, stats);
    return NextResponse.json({ ok: true, updatedAt: Date.now() });
  } catch (err) {
    const status = err instanceof GitHubError ? err.status : 500;
    console.error("Stats sync failed", err);
    // 401 means the token was revoked on GitHub: the user must sign in again.
    return NextResponse.json({ error: "Could not reach GitHub" }, { status: status === 401 ? 401 : 502 });
  }
}

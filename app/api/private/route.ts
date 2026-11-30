import { NextResponse } from "next/server";
import { excludePrivate } from "@/lib/db";
import { getCurrentUser } from "@/lib/session";

/**
 * Stops counting private repos. Turning them on goes through GitHub
 * (/api/auth/github?private=1), since it needs the `repo` scope.
 */
export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });
  await excludePrivate(user.id);
  return NextResponse.json({ ok: true });
}

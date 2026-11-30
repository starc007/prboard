import { env } from "cloudflare:workers";
import { NextResponse, type NextRequest } from "next/server";
import { upsertUser } from "@/lib/db";
import { exchangeCode, fetchUser } from "@/lib/github";
import { PRIVATE_COOKIE, SESSION_COOKIE, STATE_COOKIE, cookieOptions, createSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const secure = url.protocol === "https:";
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const expected = request.cookies.get(STATE_COOKIE)?.value;
  const wantsPrivate = request.cookies.get(PRIVATE_COOKIE)?.value === "1";

  const fail = (reason: string) => {
    const res = NextResponse.redirect(new URL(`/?error=${reason}`, url.origin));
    res.cookies.delete(STATE_COOKIE);
    res.cookies.delete(PRIVATE_COOKIE);
    return res;
  };

  if (!code || !state || !expected || state !== expected) return fail("state");

  try {
    const { token, canReadPrivate } = await exchangeCode(
      env.GITHUB_CLIENT_ID,
      env.GITHUB_CLIENT_SECRET,
      code,
      `${url.origin}/api/auth/callback`,
    );
    const gh = await fetchUser(token);
    await upsertUser(gh, token, { wantsPrivate, canReadPrivate });
    const session = await createSession(gh.id);

    // Stats sync starts from the page, so login doesn't wait ~10s on GitHub search.
    const res = NextResponse.redirect(new URL("/", url.origin));
    res.cookies.delete(STATE_COOKIE);
    res.cookies.delete(PRIVATE_COOKIE);
    res.cookies.set(SESSION_COOKIE, session.token, cookieOptions(session.maxAge, secure));
    return res;
  } catch (err) {
    console.error("GitHub login failed", err);
    return fail("github");
  }
}

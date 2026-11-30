import { env } from "cloudflare:workers";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl } from "@/lib/github";
import { PRIVATE_COOKIE, STATE_COOKIE, cookieOptions, randomToken } from "@/lib/session";

/** `?private=1` asks GitHub for private repo access too. Without it, public data only. */
export async function GET(request: NextRequest) {
  if (!env.GITHUB_CLIENT_ID) {
    return new Response("GITHUB_CLIENT_ID is not set. See README.", { status: 500 });
  }
  const url = new URL(request.url);
  const withPrivate = url.searchParams.get("private") === "1";
  const state = randomToken();
  const redirectUri = `${url.origin}/api/auth/callback`;
  const res = NextResponse.redirect(authorizeUrl(env.GITHUB_CLIENT_ID, redirectUri, state, withPrivate));
  const secure = url.protocol === "https:";
  res.cookies.set(STATE_COOKIE, state, cookieOptions(600, secure));
  if (withPrivate) res.cookies.set(PRIVATE_COOKIE, "1", cookieOptions(600, secure));
  else res.cookies.delete(PRIVATE_COOKIE);
  return res;
}

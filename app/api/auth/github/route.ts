import { env } from "cloudflare:workers";
import { NextResponse, type NextRequest } from "next/server";
import { authorizeUrl } from "@/lib/github";
import { STATE_COOKIE, cookieOptions, randomToken } from "@/lib/session";

export async function GET(request: NextRequest) {
  if (!env.GITHUB_CLIENT_ID) {
    return new Response("GITHUB_CLIENT_ID is not set. See README.", { status: 500 });
  }
  const url = new URL(request.url);
  const state = randomToken();
  const redirectUri = `${url.origin}/api/auth/callback`;
  const res = NextResponse.redirect(authorizeUrl(env.GITHUB_CLIENT_ID, redirectUri, state));
  res.cookies.set(STATE_COOKIE, state, cookieOptions(600, url.protocol === "https:"));
  return res;
}

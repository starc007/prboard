import type { MonthStat, YearStat } from "@/lib/db";

const UA = "prboard";

export type GitHubUser = { id: number; login: string; name: string | null; avatar_url: string };

export function authorizeUrl(clientId: string, redirectUri: string, state: string) {
  const url = new URL("https://github.com/login/oauth/authorize");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("state", state);
  // `repo` is the only OAuth scope that lets search see private PRs. GitHub has no
  // read-only version of it, so the token is encrypted at rest (lib/crypto.ts).
  url.searchParams.set("scope", "repo");
  return url.toString();
}

export async function exchangeCode(clientId: string, clientSecret: string, code: string, redirectUri: string) {
  const res = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify({ client_id: clientId, client_secret: clientSecret, code, redirect_uri: redirectUri }),
  });
  const data = (await res.json()) as { access_token?: string; error?: string };
  if (!data.access_token) throw new Error(`GitHub token exchange failed: ${data.error ?? res.status}`);
  return data.access_token;
}

export async function fetchUser(token: string): Promise<GitHubUser> {
  const res = await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json", "User-Agent": UA },
  });
  if (!res.ok) throw new GitHubError(res.status, "Could not load GitHub user");
  return res.json();
}

export class GitHubError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

const pad = (n: number) => String(n).padStart(2, "0");

function monthRange(year: number, month: number) {
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return `${year}-${pad(month + 1)}-01..${year}-${pad(month + 1)}-${last}`;
}

/**
 * Counts merged PRs per month for one year, split into all repos and repos the
 * user does not own. Uses GraphQL search aliases: 24 searches cost 1 point.
 */
async function fetchYear(token: string, login: string, year: number): Promise<YearStat> {
  const base = `author:${login} is:pr is:merged`;
  const fields: string[] = [];
  for (let m = 0; m < 12; m++) {
    const range = monthRange(year, m);
    fields.push(`t${m}: search(query: "${base} merged:${range}", type: ISSUE, first: 1) { issueCount }`);
    fields.push(`e${m}: search(query: "${base} -user:${login} merged:${range}", type: ISSUE, first: 1) { issueCount }`);
  }

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify({ query: `query { ${fields.join("\n")} }` }),
  });
  if (!res.ok) throw new GitHubError(res.status, "GitHub search failed");
  const json = (await res.json()) as {
    data?: Record<string, { issueCount: number }>;
    errors?: { message: string }[];
  };
  if (!json.data) throw new GitHubError(502, json.errors?.[0]?.message ?? "GitHub search failed");

  const months: MonthStat[] = Array.from({ length: 12 }, (_, m) => ({
    total: json.data![`t${m}`].issueCount,
    external: json.data![`e${m}`].issueCount,
  }));
  return {
    year,
    total: months.reduce((s, m) => s + m.total, 0),
    external: months.reduce((s, m) => s + m.external, 0),
    months,
  };
}

export function fetchStats(token: string, login: string, years: readonly number[]) {
  return Promise.all(years.map((y) => fetchYear(token, login, y)));
}

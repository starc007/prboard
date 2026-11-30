# prboard

Who shipped the most PRs this year? Connect GitHub, see your rank, and share your year.

**Live: [prboard.saura3h.xyz](https://prboard.saura3h.xyz)**

![prboard](public/og.png)

## Features

- **Leaderboard** of merged pull requests for the current year, ranked by all PRs or by PRs merged in repos you don't own (harder to game).
- **Public by default, private opt-in.** Connect with public data only, or choose to include private repos. The default board ranks everyone on public PRs, so it stays fair.
- **Your year:** rank, totals and a monthly chart split into your own repos and others'.
- **Share card:** download a 1200×630 image of your year or post it on X.
- **Built for volume:** the top 1,000 developers in a virtualized list, with gold, silver and bronze for the top 3 and a "Find me" jump to your row.
- **Light and dark** themes.
- **Private by design:** only counts are stored, never repo names or code. GitHub tokens are encrypted at rest.

## Stack

[vinext](https://github.com/cloudflare/vinext) (Next.js App Router on Vite), Cloudflare Workers and D1, Tailwind CSS and [beUI](https://beui.dev) components.

## How it works

- **Login:** GitHub OAuth with no scope by default, so the token can only read public data. Sessions are random cookies. Only their SHA-256 hash is stored.
- **Private repos are opt-in:** "Include private repos" sends the user through GitHub again with the `repo` scope (`/api/auth/github?private=1`). GitHub has no read-only version of that scope, so the app only ever calls search and every token is stored AES-GCM encrypted with `TOKEN_KEY`. The choice lives in `users.include_private`. Turning it off (`DELETE /api/private`) drops the private counts at once. GitHub keeps the granted scope until the user revokes the app in their GitHub settings, so turning it off stops counting rather than removing access.
- **Fair ranking:** the board defaults to **Public**, where everyone is measured the same way. **All** and **Private** only rank developers who opted in.
- **Org repos:** if an org restricts OAuth app access, its private PRs don't count until an org owner approves prboard.
- **Counts:** one GitHub GraphQL request runs 48 searches (12 months x all/others' repos x all/public) and costs 1 rate-limit point. Private = all - public. It takes about 10s, so the page triggers it after login instead of blocking the redirect. Only counts are saved, never repo names or code.
- **Refresh:** your counts resync when you open the page and they are older than 6 hours, or when you press refresh (5 minute cooldown).
- **Year:** the current year only.
- **Database:** `lib/schema.ts` applies each file in `migrations/` once, in name order, on the first query in each isolate, and records it in `_migrations`. Add a schema change as a new numbered `.sql` file. No manual migration step is needed.

## Setup

1. Create a GitHub OAuth App at https://github.com/settings/developers.
   - Homepage URL: `http://localhost:5179`
   - Callback URL: `http://localhost:5179/api/auth/callback`
2. Copy `.dev.vars.example` to `.dev.vars`. Fill in the client ID and secret, and set `TOKEN_KEY` to the output of `openssl rand -base64 32`.
3. Install and run:

```bash
bun install
bun run dev --port 5179
```

## Deploy

Live at https://prboard.saura3h.xyz (also https://prboard.saurabh10102.workers.dev).

Cloudflare Workers Builds deploys every push to `main` from this repo:

- Build command: empty
- Deploy command: `bun run deploy`
- Preview command: `bunx vinext-cloudflare previews deploy`

Hosting (custom domain, workers.dev, preview URLs) is set in `cloudflare.config.ts`. Keep it there: settings changed in the dashboard make the next deploy stop with a config conflict.

The production GitHub OAuth App has callbacks for both hosts (`/api/auth/callback`). Its secrets are set on the Worker under Settings > Variables and secrets: `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` and `TOKEN_KEY` (`openssl rand -base64 32`). Changing `TOKEN_KEY` later signs everyone out of syncing: their stored tokens stop decrypting and the app asks them to reconnect.

The D1 database was created on the first deploy.

## Scripts

- `bun run dev`: dev server with local D1
- `bun run check`: Worker types and typecheck
- `bun run seed [count]`: add fake developers to the local database (default 500, needs `bun run dev`). `--clear` removes them. They use negative ids, so real users are never touched.
- `bun run deploy`: build and deploy to Workers

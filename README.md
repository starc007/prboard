# prboard

A leaderboard of merged GitHub pull requests. People connect GitHub, and the board ranks them by PRs merged this year, either all PRs or only PRs merged in repos they don't own.

Built with [vinext](https://github.com/cloudflare/vinext) (Next.js App Router on Vite), Cloudflare Workers and D1, and beUI components.

## How it works

- **Login:** GitHub OAuth with no scopes, so the token can only read public data. Sessions are random cookies. Only their SHA-256 hash is stored.
- **Counts:** one GitHub GraphQL request per year runs 24 searches (12 months x all/others' repos) and costs 1 rate-limit point. It takes about 10s, so the page triggers it after login instead of blocking the redirect.
- **Refresh:** your counts resync when you open the page and they are older than 6 hours, or when you press refresh (5 minute cooldown).
- **Years:** the current year and the one before.
- **Database:** `migrations/0001_init.sql` is idempotent and runs on the first query in each isolate (`lib/schema.ts`). No migration step is needed.

## Setup

1. Create a GitHub OAuth App at https://github.com/settings/developers.
   - Homepage URL: `http://localhost:5179`
   - Callback URL: `http://localhost:5179/api/auth/callback`
2. Copy `.dev.vars.example` to `.dev.vars` and fill in the client ID and secret.
3. Install and run:

```bash
bun install
bun run dev --port 5179
```

## Deploy

Make a second OAuth App for production with the callback `https://<your-domain>/api/auth/callback`. Then:

```bash
bun run deploy
npx cf workers secrets update GITHUB_CLIENT_ID --worker prboard --text <id>
npx cf workers secrets update GITHUB_CLIENT_SECRET --worker prboard --text <secret>
```

The D1 database is created on first deploy.

## Scripts

- `bun run dev`: dev server with local D1
- `bun run check`: Worker types and typecheck
- `bun run deploy`: build and deploy to Workers

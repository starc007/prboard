# prboard

A leaderboard of merged GitHub pull requests. People connect GitHub, and the board ranks them by PRs merged this year, either all PRs or only PRs merged in repos they don't own.

Built with [vinext](https://github.com/cloudflare/vinext) (Next.js App Router on Vite), Cloudflare Workers and D1, and beUI components.

## How it works

- **Login:** GitHub OAuth with the `repo` scope, so private PRs count too. GitHub has no read-only version of that scope, so the app only ever calls search and the token is stored AES-GCM encrypted with `TOKEN_KEY`. Only counts are saved, never repo names or code. Sessions are random cookies. Only their SHA-256 hash is stored.
- **Org repos:** if an org restricts OAuth app access, its private PRs don't count until an org owner approves prboard.
- **Counts:** one GitHub GraphQL request runs 48 searches (12 months x all/others' repos x all/public) and costs 1 rate-limit point. Private = all - public. The board filters by All, Public or Private repos. It takes about 10s, so the page triggers it after login instead of blocking the redirect.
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

Make a second OAuth App for production with the callback `https://<your-domain>/api/auth/callback`. Then:

```bash
bun run deploy
npx cf workers secrets update GITHUB_CLIENT_ID --worker prboard --text <id>
npx cf workers secrets update GITHUB_CLIENT_SECRET --worker prboard --text <secret>
npx cf workers secrets update TOKEN_KEY --worker prboard --text "$(openssl rand -base64 32)"
```

Changing `TOKEN_KEY` later signs everyone out of syncing: their stored tokens stop decrypting and the app asks them to reconnect.

The D1 database is created on first deploy.

## Scripts

- `bun run dev`: dev server with local D1
- `bun run check`: Worker types and typecheck
- `bun run seed [count]`: add fake developers to the local database (default 500, needs `bun run dev`). `--clear` removes them. They use negative ids, so real users are never touched.
- `bun run deploy`: build and deploy to Workers

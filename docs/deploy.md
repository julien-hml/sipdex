# Deploying Sipdex (Cloudflare Workers + Neon)

Two Workers per environment, deployed by GitHub Actions only, and one Neon
project whose branches hold every database:

| Worker       | App            | Serves                                              |
| ------------ | -------------- | --------------------------------------------------- |
| `sipdex-api` | `apps/backend` | the Hono API (`/api/*`, better-auth)                |
| `sipdex-web` | `apps/web`     | the Next.js app (OpenNext), which rewrites `/api/*` |

```text
Neon project `sipdex`
└── main (default)       production
    └── preview          production's catalog, without users
        ├── dev          develop
        └── preview/pr-<n>   one per pull request, deleted when it closes
```

```text
push to main     -> production   migrate main -> sipdex-api, sipdex-web -> smoke test
push to develop  -> dev          migrate dev -> sipdex-api-dev, sipdex-web-dev -> smoke test
pull request     -> preview      branch preview/pr-<n> -> migrate -> sipdex-api-pr-<n>, sipdex-web-pr-<n> -> comment
```

Workers live on `https://<name>.<subdomain>.workers.dev`; production can use
custom domains instead. [cf-deploy.sh](../.github/scripts/cf-deploy.sh)
deploys the API, then builds the web app with `NEXT_PUBLIC_API_URL` pointing at
it and deploys it. The API's secrets are uploaded with its code
(`--secrets-file`), from the GitHub environment of the deploy. The smoke test
calls `<app>/api/health` through the web app's rewrite, so it checks both
Workers and the database.

On Workers, each request gets its own database connection through Neon's
pooler (`runWithDatabase` in `packages/api/src/db`); locally the API keeps one
shared pool. Migrations use direct connections.

## Quick path

Run `bash scripts/setup-deploy.sh` (Git Bash on Windows) from the repo root,
with `gh` signed in. With a Cloudflare API token and a Neon API key it:

1. checks the Cloudflare account and its workers.dev subdomain;
2. sets the auth secrets of the `production`, `dev` and `preview` GitHub
   environments;
3. creates the R2 bucket `sipdex-images` and its public URL, sets the S3
   secrets, and copies the current images into it;
4. creates the Neon project, migrates production and copies the current
   production database (Supabase) into it;
5. creates the `preview` and `dev` branches and removes the users from
   `preview`;
6. sets the database secrets, optional custom domains, and turns the deploys
   on: it can deploy `develop`, `main` and the open PRs.

Values are kept in `.env.deploy` (git-ignored): a re-run presses Enter
through what's done. Run it again whenever you want to refresh `preview` with
production's catalog.

## Images on R2

The API keeps using the S3 API (`@aws-sdk/client-s3`), pointed at R2:
`S3_URL` is `https://<account id>.r2.cloudflarestorage.com` and the access
keys come from an R2 API token. Production, dev and previews share the
`sipdex-images` bucket, because their databases copy production's catalog,
which points at its images; uploads made on dev or a preview land there too.
The database stores image keys and the API builds the URLs from
`S3_PUBLIC_URL`, so moving storage only means copying the objects
(`pnpm --filter @sipdex/api images:copy`: `SOURCE_S3_*` to `S3_*`, same keys,
skips those already copied) and changing `S3_PUBLIC_URL`. Locally, RustFS
stays the storage (`pnpm docker:up`).

## Moving production off Vercel and Supabase

The copy (`pnpm --filter @sipdex/api db:copy`, every table, in one
transaction) is a snapshot: writes to the old database after it are lost. Run
the wizard's copy right before deploying `main`, when nobody is using the app;
the wizard offers to copy the images uploaded since its first image copy too.
Until that deploy, production keeps running on Vercel and Supabase. Reuse the
production `BETTER_AUTH_SECRET` so sessions survive the move, and point the
mobile app's `EXPO_PUBLIC_API_URL` at the new API. Delete the Vercel projects
once production works on Cloudflare.

## By hand

### Cloudflare

Enable the workers.dev subdomain (Workers & Pages → Settings) and create an
API token from the "Edit Cloudflare Workers" template. For custom domains,
deploy once, then add them to `sipdex-web` and `sipdex-api` (Settings →
Domains & Routes) and set `PRODUCTION_URL` / `PRODUCTION_API_URL`.

For images, create the R2 bucket `sipdex-images`, give it a public URL
(Settings → Custom Domains, or Public Development URL for a rate-limited
r2.dev one) and an R2 API token with Object Read & Write on it (R2 → Manage
API tokens).

### Neon

Create a project `sipdex` in the region nearest most users. Its default branch
is production: `pnpm db:migrate` it, then copy the old database in
(`SOURCE_DATABASE_URL=<old> DATABASE_URL=<neon main> pnpm --filter @sipdex/api db:copy`).
Branch `preview` from it and run `DELETE FROM users; DELETE FROM verifications;`
on `preview`, then branch `dev` from `preview`. No branch may have an
expiration date: Neon cannot copy branches from one.

### GitHub Actions

| Where      | Kind     | Name                         | Value                                                |
| ---------- | -------- | ---------------------------- | ---------------------------------------------------- |
| repository | secret   | `CLOUDFLARE_API_TOKEN`       | "Edit Cloudflare Workers" token                      |
| repository | secret   | `NEON_API_KEY`               | Neon API key                                         |
| repository | variable | `CLOUDFLARE_ACCOUNT_ID`      | Cloudflare account id                                |
| repository | variable | `NEON_PROJECT_ID`            | Neon project id                                      |
| repository | variable | `NEON_PREVIEW_PARENT_BRANCH` | optional, defaults to `preview`                      |
| repository | variable | `PRODUCTION_URL`             | optional custom domain of `sipdex-web` (`https://…`) |
| repository | variable | `PRODUCTION_API_URL`         | optional custom domain of `sipdex-api` (`https://…`) |

Each of the `production`, `dev` and `preview` environments holds the API's
secrets: `BETTER_AUTH_SECRET` (≥ 32 characters, its own per environment), and
the same R2 values in `S3_URL`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`,
`S3_SECRET_ACCESS_KEY` and `S3_PUBLIC_URL` (with its trailing `/`, see
`.env.production.example`). `production` and `dev` also
hold `DATABASE_URL` (their Neon branch, direct: migrations) and
`DATABASE_POOLED_URL` (the same branch, pooled: the Workers).

The `deploy` job of [ci.yml](../.github/workflows/ci.yml) is skipped while
`CLOUDFLARE_ACCOUNT_ID` is unset, and
[preview.yml](../.github/workflows/preview.yml) while `NEON_PROJECT_ID` is
too: set them last. They must be **repository** variables (job conditions
cannot read environment variables). `gh workflow run ci.yml --ref main`
redeploys without a new commit.

## PR previews

Each push to a pull request reuses its Neon branch (data created while testing
survives), applies its migrations, redeploys both Workers under the same names
and updates a sticky comment with the URLs. Closing the PR deletes the Workers
and the branch.

## Locally on Workers

`pnpm --filter @sipdex/backend exec wrangler dev` runs the API in the Workers
runtime, with its variables in `apps/backend/.dev.vars` (git-ignored).
`pnpm --filter @sipdex/web cf:preview` builds and runs the web app the same way
(OpenNext needs Linux, macOS or WSL: it fails on plain Windows).

# Deploying Sipdex (Cloudflare Workers + Neon)

Two Workers per environment, deployed by GitHub Actions only, and one Neon
project whose branches hold every database:

| Worker       | App            | Serves                                              |
| ------------ | -------------- | --------------------------------------------------- |
| `sipdex`     | `apps/web`     | the Next.js app (OpenNext), which rewrites `/api/*` |
| `sipdex-api` | `apps/backend` | the Hono API (`/api/*`, better-auth)                |

```text
Neon project `sipdex`
└── main (default)           production
    └── preview              production's catalog + test accounts, no real users
        └── preview/pr-<n>   one per pull request: a fresh copy on each push
```

```text
push to main  -> production  migrate main -> sipdex-api, sipdex -> smoke test
pull request  -> preview     copy preview to preview/pr-<n> -> migrate -> sipdex-api-pr-<n>, sipdex-pr-<n> -> comment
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
2. sets the auth secrets of the `production` and `preview` GitHub
   environments;
3. creates the R2 bucket `sipdex-images` and its public URL, and sets the S3
   secrets;
4. creates the Neon project and migrates production;
5. creates the `preview` branch, removes the users from it and seeds the
   test accounts;
6. sets the database secrets, optional custom domains, and turns the deploys
   on: it can deploy `main` and the open PRs.

Values are kept in `.env.deploy` (git-ignored): a re-run presses Enter
through what's done. Run it again whenever you want to refresh `preview` with
production's catalog.

## Images on R2

The API uses the S3 API (`@aws-sdk/client-s3`), pointed at R2: `S3_URL` is
`https://<account id>.r2.cloudflarestorage.com` and the access keys come from
an R2 API token. Production and previews share the `sipdex-images` bucket,
because preview databases copy production's catalog, which points at its
images. Uploads made on a preview go to its `preview/` folder
(`S3_KEY_PREFIX`), apart from production's images. The database stores image
keys and the API builds the URLs from `S3_PUBLIC_URL`. Locally, RustFS is the
storage (`pnpm docker:up`).

## By hand

### Cloudflare

Enable the workers.dev subdomain (Workers & Pages → Settings) and create an
API token from the "Edit Cloudflare Workers" template. For custom domains,
deploy once, then add them to `sipdex` and `sipdex-api` (Settings →
Domains & Routes) and set `PRODUCTION_URL` / `PRODUCTION_API_URL`.

For images, create the R2 bucket `sipdex-images`, give it a public URL
(Settings → Custom Domains, or Public Development URL for a rate-limited
r2.dev one) and an R2 API token with Object Read & Write on it (R2 → Manage
API tokens).

### Neon

Create a project `sipdex` in the region nearest most users. Its default branch
is production: `pnpm db:migrate` it. Branch `preview` from it and run
`DELETE FROM users; DELETE FROM verifications;` on `preview`, then seed the
test accounts:
`DATABASE_URL=<preview> pnpm --filter @sipdex/api db:seed-accounts`. No branch may
have an expiration date: Neon cannot copy branches from one.

### GitHub Actions

| Where      | Kind     | Name                         | Value                                                |
| ---------- | -------- | ---------------------------- | ---------------------------------------------------- |
| repository | secret   | `CLOUDFLARE_API_TOKEN`       | "Edit Cloudflare Workers" token                      |
| repository | secret   | `NEON_API_KEY`               | Neon API key                                         |
| repository | variable | `CLOUDFLARE_ACCOUNT_ID`      | Cloudflare account id                                |
| repository | variable | `NEON_PROJECT_ID`            | Neon project id                                      |
| repository | variable | `NEON_PREVIEW_PARENT_BRANCH` | optional, defaults to `preview`                      |
| repository | variable | `PRODUCTION_URL`             | optional custom domain of `sipdex` (`https://…`)     |
| repository | variable | `PRODUCTION_API_URL`         | optional custom domain of `sipdex-api` (`https://…`) |

The `production` and `preview` environments hold the API's secrets:
`BETTER_AUTH_SECRET` (≥ 32 characters, its own per environment), and the same
R2 values in `S3_URL`, `S3_BUCKET_NAME`, `S3_ACCESS_KEY_ID`,
`S3_SECRET_ACCESS_KEY` and `S3_PUBLIC_URL` (with its trailing `/`, see
`.env.production.example`). `production` also holds `DATABASE_URL` (Neon
`main`, direct: migrations) and `DATABASE_POOLED_URL` (the same branch,
pooled: the Workers).

The `deploy` job of [ci.yml](../.github/workflows/ci.yml) is skipped while
`CLOUDFLARE_ACCOUNT_ID` is unset, and
[preview.yml](../.github/workflows/preview.yml) while `NEON_PROJECT_ID` is
too: set them last. They must be **repository** variables (job conditions
cannot read environment variables). `gh workflow run ci.yml --ref main`
redeploys without a new commit.

## Catalog

The countries (all of ISO 3166), brands and drinks of
[catalog-data.ts](../packages/api/scripts/catalog-data.ts) are seeded by
`pnpm --filter @sipdex/api seed:catalog`: it adds what is missing, with a
plain-color placeholder image for each new brand or drink, and keeps the rest.
Run the **Seed catalog** workflow (`gh workflow run seed-catalog.yml`) to add
them to production; PR previews run it on their branch. To replace a
placeholder, upload the real image to R2 under the same key
(`brands/<brand>`, `<brand>/<drink>`).

## PR previews

Each push to a pull request gives it a fresh copy of `preview`: the first push
creates its Neon branch, later ones reset it to `preview` (data created while
testing is lost). Then it applies the PR's migrations, redeploys both Workers
under the same names and updates a sticky comment with the URLs. Closing the PR
deletes the Workers and the branch.

`preview` carries the seed accounts, so every PR has them: `admin@sipdex.io`
and `user@sipdex.io`, password `Password123!`
([seed-data.ts](../packages/api/scripts/seed-data.ts)), with a few tastings.
Anyone with a preview URL can sign in with them, admin included: previews hold
no real user data, and their uploads stay in `preview/`.

## Locally on Workers

`pnpm --filter @sipdex/backend exec wrangler dev` runs the API in the Workers
runtime, with its variables in `apps/backend/.dev.vars` (git-ignored).
`pnpm --filter @sipdex/web cf:preview` builds and runs the web app the same way
(OpenNext needs Linux, macOS or WSL: it fails on plain Windows).

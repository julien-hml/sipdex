# Deploying Sipdex (Vercel + Neon)

Two Vercel projects, both deployed by GitHub Actions only, and one Neon
project whose branches hold every database:

| Vercel project   | Root Directory | Serves                                              |
| ---------------- | -------------- | --------------------------------------------------- |
| `sipdex-backend` | `apps/backend` | the Hono API (`/api/*`, better-auth) as a function  |
| `sipdex-web`     | `apps/web`     | the Next.js app, which rewrites `/api/*` to the API |

```text
Neon project `sipdex`
└── main (default)       production
    └── preview          production's catalog, without users
        ├── dev          develop
        └── preview/pr-<n>   one per pull request, deleted when it closes
```

```text
push to main     -> production   migrate main -> vercel deploy --prod -> smoke test
push to develop  -> dev          migrate dev -> preview deploy on sipdex(-api)-dev.vercel.app -> smoke test
pull request     -> preview      branch preview/pr-<n> -> migrate -> preview deploy on sipdex(-api)-pr-<n>.vercel.app -> comment
```

The `vercel.json` of each app turns off Vercel's own Git deployments, so
migrations always run before a deploy. The smoke test calls `<app>/api/health`
through the web app's rewrite, so it checks both deployments and the database.
Migrations use direct connections; the Vercel functions go through Neon's
pooler.

## Quick path

Run `bash scripts/setup-deploy.sh` (Git Bash on Windows) from the repo root,
with `gh` signed in. With a Vercel token and a Neon API key it:

1. finds the Vercel team and projects, turns off Vercel Authentication and
   adds the missing environment variables;
2. creates the Neon project, migrates production and copies the current
   production database (Supabase) into it;
3. creates the `preview` and `dev` branches and removes the users from
   `preview`;
4. sets every GitHub secret and variable and points production at Neon;
5. turns the deploys on and can deploy `develop`, `main` and the open PRs.

Values are kept in `.env.deploy` (git-ignored): a re-run presses Enter
through what's done. Run it again whenever you want to refresh `preview` with
production's catalog.

## Moving production to Neon

The copy (`pnpm --filter @sipdex/api db:copy`, every table, in one
transaction) is a snapshot: writes to the old database after it are lost. Run
the wizard's copy right before deploying `main`, when nobody is using the app.
Until that deploy, production keeps running on the old database.

## By hand

### Vercel projects

- **Environment Variables**: the backend needs `BETTER_AUTH_SECRET`,
  `MOBILE_ORIGIN` and the `S3_*` variables (see `.env.production.example`) in
  **Production** and **Preview**, plus `DATABASE_URL` (Neon `main`, pooled),
  `BASE_URL`, `BETTER_AUTH_URL` and `TRUSTED_ORIGINS` in Production. The web
  app needs `NEXT_PUBLIC_API_URL` in Production. Dev and PR previews override
  the database and URL variables per deployment.
- **Deployment Protection**: turn off Vercel Authentication on
  `sipdex-backend` (the web app's server-side `/api` rewrite cannot sign in to
  Vercel) and on `sipdex-web` if reviewers should open previews without a
  Vercel account.
- **Environments → Production → Branch Tracking**: `main`.

### Neon

Create a project `sipdex` near the Vercel functions' region. Its default
branch is production: `pnpm db:migrate` it, then copy the old database in
(`SOURCE_DATABASE_URL=<old> DATABASE_URL=<neon main> pnpm --filter @sipdex/api db:copy`).
Branch `preview` from it and run `DELETE FROM users; DELETE FROM verifications;`
on `preview`, then branch `dev` from `preview`. No branch may have an
expiration date: Neon cannot copy branches from one.

### GitHub Actions

| Where                    | Kind     | Name                         | Value                                              |
| ------------------------ | -------- | ---------------------------- | -------------------------------------------------- |
| repository               | secret   | `VERCEL_TOKEN`               | <https://vercel.com/account/tokens>, team scope    |
| repository               | secret   | `NEON_API_KEY`               | Neon API key                                       |
| repository               | variable | `VERCEL_ORG_ID`              | team id (Team Settings → General)                  |
| repository               | variable | `VERCEL_BACKEND_PROJECT_ID`  | `prj_2YPaj7EImBTZFWzopKdVtbBbcCzA`                 |
| repository               | variable | `VERCEL_WEB_PROJECT_ID`      | `prj_Ce0BFIqRgbu675wIRAzJWDchJrd3`                 |
| repository               | variable | `PRODUCTION_URL`             | `https://<your-domain>` (smoke test of production) |
| repository               | variable | `NEON_PROJECT_ID`            | Neon project id                                    |
| repository               | variable | `NEON_PREVIEW_PARENT_BRANCH` | optional, defaults to `preview`                    |
| `production` environment | secret   | `DATABASE_URL`               | Neon `main`, direct (migrations)                   |
| `dev` environment        | secret   | `DATABASE_URL`               | Neon `dev`, direct (migrations)                    |
| `dev` environment        | secret   | `DATABASE_POOLED_URL`        | Neon `dev`, pooled (the dev deployment)            |

The `deploy` job of [ci.yml](../.github/workflows/ci.yml) is skipped while
`VERCEL_ORG_ID` is unset, and [preview.yml](../.github/workflows/preview.yml)
while `NEON_PROJECT_ID` is too: set them last. They must be **repository**
variables (job conditions cannot read environment variables).
`gh workflow run ci.yml --ref main` redeploys without a new commit.

## PR previews

Each push to a pull request reuses its Neon branch (data created while testing
survives), applies its migrations, redeploys both apps on the same aliases and
updates a sticky comment with the URLs. Closing the PR deletes the deployments
and the branch. Previews use the Preview S3 variables of `sipdex-backend`:
images uploaded on a preview land in that bucket.

# Deploying Sipdex to Vercel

Two Vercel projects, both deployed by GitHub Actions only:

| Project          | Root Directory | Serves                                              |
| ---------------- | -------------- | --------------------------------------------------- |
| `sipdex-backend` | `apps/backend` | the Hono API (`/api/*`, better-auth) as a function  |
| `sipdex-web`     | `apps/web`     | the Next.js app, which rewrites `/api/*` to the API |

The `vercel.json` of each app turns off Vercel's own Git deployments, so
migrations always run before a deploy.

```text
push to main     -> production   migrate (production DATABASE_URL) -> vercel deploy --prod -> smoke test
push to develop  -> dev          migrate (dev DATABASE_URL) -> preview deploy on sipdex(-api)-dev.vercel.app -> smoke test
pull request     -> preview      Neon branch -> migrate -> preview deploy on sipdex(-api)-pr-<n>.vercel.app -> comment
```

The smoke test calls `<app>/api/health` through the web app's rewrite, so it
checks both deployments and the database.

**Quick path:** run `bash scripts/setup-deploy.sh` (Git Bash on Windows) from
the repo root. With a Vercel token it finds the team and projects, turns off
Vercel Authentication, adds the missing environment variables, sets the GitHub
secrets and variables (sections 1 and 2 below) and can start a first deploy.

## 1. Vercel projects

In each project (Settings):

- **Environment Variables**: the backend needs `BETTER_AUTH_SECRET`,
  `MOBILE_ORIGIN` and the `S3_*` variables (see `.env.production.example`) in
  **Production** and **Preview**, plus `DATABASE_URL`, `BASE_URL`,
  `BETTER_AUTH_URL` and `TRUSTED_ORIGINS` in Production. The web app needs
  `NEXT_PUBLIC_API_URL` in Production. Dev and PR previews override the
  database and URL variables per deployment.
- **Deployment Protection**: turn off Vercel Authentication on
  `sipdex-backend` (the web app's server-side `/api` rewrite cannot sign in to
  Vercel) and on `sipdex-web` if reviewers should open previews without a
  Vercel account.
- **Git → Production Branch**: `main`.

## 2. GitHub Actions

| Where                    | Kind     | Name                        | Value                                                              |
| ------------------------ | -------- | --------------------------- | ------------------------------------------------------------------ |
| repository               | secret   | `VERCEL_TOKEN`              | <https://vercel.com/account/tokens>, scoped to the team            |
| repository               | variable | `VERCEL_ORG_ID`             | team id (Team Settings → General)                                  |
| repository               | variable | `VERCEL_BACKEND_PROJECT_ID` | `prj_2YPaj7EImBTZFWzopKdVtbBbcCzA`                                 |
| repository               | variable | `VERCEL_WEB_PROJECT_ID`     | `prj_Ce0BFIqRgbu675wIRAzJWDchJrd3`                                 |
| repository               | variable | `PRODUCTION_URL`            | `https://<your-domain>` (smoke test of production)                 |
| `production` environment | secret   | `DATABASE_URL`              | production database (migrations)                                   |
| `dev` environment        | secret   | `DATABASE_URL`              | dev database (migrations and the dev deployment: use a pooled URL) |

The `deploy` job of [ci.yml](../.github/workflows/ci.yml) is skipped while
`VERCEL_ORG_ID` is unset: set it last. They must be **repository** variables
(job conditions cannot read environment variables).
`gh workflow run ci.yml --ref main` redeploys without a new commit.

## PR previews

[preview.yml](../.github/workflows/preview.yml) gives every pull request its
own environment, refreshed on each push and deleted when the PR is closed:

```text
Neon branch  preview/pr-<n>                  <- branched from the `preview` branch, then db:migrate
API          sipdex-api-pr-<n>.vercel.app    <- DATABASE_URL (pooled), BASE_URL, BETTER_AUTH_URL, TRUSTED_ORIGINS
Web          sipdex-pr-<n>.vercel.app        <- built with NEXT_PUBLIC_API_URL = the API alias
PR comment   preview URLs                    <- sticky, updated on every deploy
```

Previews use their own [Neon](https://neon.tech) project, whatever hosts
production.

**Quick path:** run `bash scripts/setup-previews.sh` after
`setup-deploy.sh`. With a Neon API key it creates the project and its
`preview` branch, migrates it, copies the catalog into it, sets the GitHub
secret and variable, and re-runs the open PR previews.

1. Create a Neon project and, in it, a branch named `preview` **without
   user data**: migrate it and fill it with the catalog (countries, brands,
   drinks) of another database, e.g. dev:
   `DATABASE_URL=<preview branch> pnpm db:migrate`, then
   `SOURCE_DATABASE_URL=<dev> DATABASE_URL=<preview branch> pnpm --filter @sipdex/api db:copy-catalog`.
   PR branches are copies of it. Remove any expiration date from it.
2. Set up Vercel and GitHub as in sections 1 and 2 (the Preview variables and
   the protection settings matter here).
3. Add:

| Where                 | Kind     | Name                         | Value                           |
| --------------------- | -------- | ---------------------------- | ------------------------------- |
| `preview` environment | secret   | `NEON_API_KEY`               | Neon API key                    |
| repository            | variable | `NEON_PROJECT_ID`            | Neon project id                 |
| repository            | variable | `NEON_PREVIEW_PARENT_BRANCH` | optional, defaults to `preview` |

Previews are skipped while `NEON_PROJECT_ID` or `VERCEL_ORG_ID` is unset.

Previews share the Preview S3 bucket of `sipdex-backend`: images uploaded on a
preview land there.

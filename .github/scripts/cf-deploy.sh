#!/usr/bin/env bash
# Deploys the API Worker (apps/backend), then the web app Worker (apps/web,
# whose build inlines the API URL), from the repository root. Production and PR
# previews are the same Workers under different names.
#
#   API_NAME, WEB_NAME   Worker names (sipdex-api / sipdex in production)
#   API_URL, APP_URL     optional public URLs (custom domains); default to
#                        https://<name>.<account subdomain>.workers.dev
#   DATABASE_URL         the database the API uses (pooled connection string)
#   BETTER_AUTH_SECRET, S3_URL, S3_BUCKET_NAME, S3_ACCESS_KEY_ID,
#   S3_SECRET_ACCESS_KEY, S3_PUBLIC_URL   the API's other secrets
#   S3_KEY_PREFIX        optional folder for new uploads (`preview/` on PRs)
#
# The secrets are uploaded with the code (--secrets-file): the API reads them
# when the Worker starts, so even its first deploy has them. Writes api_url
# and web_url to $GITHUB_OUTPUT.
set -euo pipefail

: "${CLOUDFLARE_API_TOKEN:?}" "${CLOUDFLARE_ACCOUNT_ID:?}"
: "${API_NAME:?}" "${WEB_NAME:?}" "${DATABASE_URL:?}"

subdomain=$(curl -sS -H "Authorization: Bearer $CLOUDFLARE_API_TOKEN" \
  "https://api.cloudflare.com/client/v4/accounts/$CLOUDFLARE_ACCOUNT_ID/workers/subdomain" |
  node -e 'let s = ""; process.stdin.on("data", (c) => (s += c)).on("end", () =>
    process.stdout.write(JSON.parse(s).result?.subdomain ?? ""))')
if [ -z "$subdomain" ]; then
  echo "::error::No workers.dev subdomain: enable it (Workers & Pages → Settings → Subdomain)."
  exit 1
fi

api_url=${API_URL:-https://$API_NAME.$subdomain.workers.dev}
web_url=${APP_URL:-https://$WEB_NAME.$subdomain.workers.dev}

secrets=$(mktemp)
trap 'rm -f "$secrets"' EXIT
# Same layout as .env.production.example: better-auth lives on the API, and
# the browser reaches it through the web app's /api rewrite.
PUBLIC_API_URL=$api_url PUBLIC_WEB_URL=$web_url node -e '
  const e = process.env
  const secrets = {
    DATABASE_URL: e.DATABASE_URL,
    BASE_URL: e.PUBLIC_API_URL,
    BETTER_AUTH_URL: e.PUBLIC_API_URL,
    TRUSTED_ORIGINS: e.PUBLIC_WEB_URL,
    WEB_URL: e.PUBLIC_WEB_URL,
    BETTER_AUTH_SECRET: e.BETTER_AUTH_SECRET,
    S3_URL: e.S3_URL,
    S3_BUCKET_NAME: e.S3_BUCKET_NAME,
    S3_ACCESS_KEY_ID: e.S3_ACCESS_KEY_ID,
    S3_SECRET_ACCESS_KEY: e.S3_SECRET_ACCESS_KEY,
    S3_PUBLIC_URL: e.S3_PUBLIC_URL,
    S3_KEY_PREFIX: e.S3_KEY_PREFIX,
  }
  // Unset ones are left out: the Worker keeps what an earlier deploy set.
  process.stdout.write(JSON.stringify(
    Object.fromEntries(Object.entries(secrets).filter(([, v]) => v)),
  ))
' > "$secrets"

(cd apps/backend && pnpm exec wrangler deploy --name "$API_NAME" --secrets-file "$secrets")

(
  cd apps/web
  NEXT_PUBLIC_API_URL=$api_url pnpm cf:build
  pnpm exec wrangler deploy --name "$WEB_NAME"
)

echo "Deployed $api_url and $web_url"
echo "api_url=$api_url" >> "$GITHUB_OUTPUT"
echo "web_url=$web_url" >> "$GITHUB_OUTPUT"

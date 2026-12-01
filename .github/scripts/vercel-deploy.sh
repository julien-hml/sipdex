#!/usr/bin/env bash
# Deploys sipdex-backend, then sipdex-web (whose build inlines the API URL),
# with the Vercel CLI. Vercel builds each project remotely from its Root
# Directory (apps/backend, apps/web), so this runs from the repository root.
#
#   TARGET=production   `vercel deploy --prod`: production domains and the
#                       Production environment variables of each project.
#   TARGET=preview      a preview deployment of each project, aliased to
#                       https://$API_ALIAS and https://$WEB_ALIAS so the URLs
#                       stay the same across pushes. DATABASE_URL and the
#                       URLs below override the projects' Preview variables.
#
# Writes api_url and web_url to $GITHUB_OUTPUT.
set -euo pipefail

: "${VERCEL_TOKEN:?}" "${VERCEL_ORG_ID:?}" "${TARGET:?}"
: "${VERCEL_BACKEND_PROJECT_ID:?}" "${VERCEL_WEB_PROJECT_ID:?}"

# The CLI picks the project from VERCEL_ORG_ID + VERCEL_PROJECT_ID. Logs go to
# stderr, the deployment URL to stdout.
vercel_for() {
  local project=$1
  shift
  VERCEL_PROJECT_ID=$project vercel --token "$VERCEL_TOKEN" "$@"
}

if [ "$TARGET" = production ]; then
  api=$(vercel_for "$VERCEL_BACKEND_PROJECT_ID" deploy --prod --yes)
  web=$(vercel_for "$VERCEL_WEB_PROJECT_ID" deploy --prod --yes)
  echo "Deployed $api and $web"
  echo "api_url=$api" >> "$GITHUB_OUTPUT"
  echo "web_url=$web" >> "$GITHUB_OUTPUT"
  exit 0
fi

: "${API_ALIAS:?}" "${WEB_ALIAS:?}" "${DATABASE_URL:?}"
api_url="https://$API_ALIAS"
web_url="https://$WEB_ALIAS"

# Same layout as production (.env.production.example): better-auth lives on
# the API, and the browser reaches it through the web app's /api rewrite.
api=$(vercel_for "$VERCEL_BACKEND_PROJECT_ID" deploy --yes \
  --env "DATABASE_URL=$DATABASE_URL" \
  --env "BASE_URL=$api_url" \
  --env "BETTER_AUTH_URL=$api_url" \
  --env "TRUSTED_ORIGINS=$web_url")
vercel_for "$VERCEL_BACKEND_PROJECT_ID" alias set "$api" "$API_ALIAS"

web=$(vercel_for "$VERCEL_WEB_PROJECT_ID" deploy --yes \
  --build-env "NEXT_PUBLIC_API_URL=$api_url" \
  --env "NEXT_PUBLIC_API_URL=$api_url")
vercel_for "$VERCEL_WEB_PROJECT_ID" alias set "$web" "$WEB_ALIAS"

echo "api_url=$api_url" >> "$GITHUB_OUTPUT"
echo "web_url=$web_url" >> "$GITHUB_OUTPUT"

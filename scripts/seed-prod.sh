#!/usr/bin/env bash
# Seeds a remote database (production: the Neon `main` branch) with
# `pnpm seed`. Asks for the database URL and the secrets the seed needs,
# then asks you to confirm, because the seed first DELETES every country,
# brand, drink, tasting and user of that database.
#
# Run it from the repo root of an up-to-date `main` checkout, dependencies
# installed, so the seed matches production's schema:
#   bash scripts/seed-prod.sh
set -euo pipefail

cd "$(dirname "$0")/.."

ask() { # ask VAR "label" [default]
  local value
  read -r -p "$2${3:+ [$3]}: " value
  printf -v "$1" '%s' "${value:-${3:-}}"
}

ask_secret() { # ask_secret VAR "label"
  local value
  read -r -s -p "$2: " value
  echo
  printf -v "$1" '%s' "$value"
}

require() { # require VAR...
  for name in "$@"; do
    if [ -z "${!name}" ]; then
      echo "❌ $name is required" >&2
      exit 1
    fi
  done
}

echo "Seed a remote database. Values are kept in this shell only."
echo

ask_secret DATABASE_URL "Database URL (Neon main, direct connection)"
ask_secret BETTER_AUTH_SECRET "BETTER_AUTH_SECRET (production's)"
echo
echo "Images go to R2 (bucket shared by production and previews):"
ask S3_URL "S3_URL (https://<account id>.r2.cloudflarestorage.com)"
ask S3_BUCKET_NAME "S3_BUCKET_NAME" "sipdex-images"
ask_secret S3_ACCESS_KEY_ID "S3_ACCESS_KEY_ID"
ask_secret S3_SECRET_ACCESS_KEY "S3_SECRET_ACCESS_KEY"
ask S3_PUBLIC_URL "S3_PUBLIC_URL (public URL of the bucket)"

require DATABASE_URL BETTER_AUTH_SECRET S3_URL S3_BUCKET_NAME \
  S3_ACCESS_KEY_ID S3_SECRET_ACCESS_KEY S3_PUBLIC_URL

case "$S3_PUBLIC_URL" in
  */) ;;
  *) S3_PUBLIC_URL="$S3_PUBLIC_URL/" ;;
esac

# Host and database name only, never the password.
target=$(printf '%s' "$DATABASE_URL" | sed -E 's#^[a-z]+://([^@]*@)?([^/?]+)(/[^?]*)?.*#\2\3#')

echo
echo "⚠️  This DELETES every user, tasting, drink, brand and country of:"
echo "      $target"
echo "    and replaces them with the seed data."
read -r -p "Type the host shown above to go on: " confirm

if [ "$confirm" != "${target%%/*}" ]; then
  echo "Cancelled." >&2
  exit 1
fi

# Exported variables win over packages/api/.env (dotenv does not override).
export DATABASE_URL BETTER_AUTH_SECRET S3_URL S3_BUCKET_NAME \
  S3_ACCESS_KEY_ID S3_SECRET_ACCESS_KEY S3_PUBLIC_URL
export MOBILE_ORIGIN="${MOBILE_ORIGIN:-sipdex://}"
export NODE_ENV=production

pnpm --filter @sipdex/api seed

echo
echo "✅ Seeded $target"

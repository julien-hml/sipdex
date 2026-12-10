#!/usr/bin/env bash
# Adds the seed's countries to a remote database (production: the Neon `main`
# branch). Deletes nothing: countries already there are skipped.
#
# Run it from the repo root, dependencies installed:
#   bash scripts/seed-countries.sh
set -euo pipefail

cd "$(dirname "$0")/.."

read -r -s -p "Database URL (Neon main, direct connection): " DATABASE_URL
echo

if [ -z "$DATABASE_URL" ]; then
  echo "❌ The database URL is required" >&2
  exit 1
fi

# Host and database name only, never the password.
target=$(printf '%s' "$DATABASE_URL" | sed -E 's#^[a-z]+://([^@]*@)?([^/?]+)(/[^?]*)?.*#\2\3#')

read -r -p "Add the countries to $target? [y/N] " confirm

case "$confirm" in
  y | Y | yes) ;;
  *)
    echo "Cancelled." >&2
    exit 1
    ;;
esac

# Exported variables win over packages/api/.env (dotenv does not override).
export DATABASE_URL
export NODE_ENV=production

pnpm --filter @sipdex/api seed:countries

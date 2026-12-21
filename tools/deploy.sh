#!/bin/sh
# Publishes app/public. The Cloudflare token and account id come from the clone's gitignored .env,
# beside its git folder, so every worktree finds the same one. Nothing here prints them.
set -eu

common="$(git rev-parse --path-format=absolute --git-common-dir)"
env_file="$(dirname "$common")/.env"
if [ ! -f "$env_file" ]; then
  echo "deploy: no $env_file (README, Deploying)" >&2
  exit 1
fi

# The value of one KEY=value line, without quotes; the file is read, never run.
value() {
  sed -n "s/^\(export \)\{0,1\}$1=//p" "$env_file" | tail -n 1 | tr -d "\"'\r"
}

for name in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID; do
  v="$(value "$name")"
  if [ -z "$v" ]; then
    echo "deploy: $name is missing from $env_file" >&2
    exit 1
  fi
  export "$name=$v"
done

exec pnpm exec wrangler pages deploy app/public \
  --project-name "${PAGES_PROJECT:-tradeoffapp}" --branch main --commit-dirty=true

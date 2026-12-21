#!/bin/sh
# Publishes app/dist, the built app (`./tradeoff deploy` builds it first). The Cloudflare token and account id come from the clone's gitignored .env,
# beside its git folder, so every worktree finds the same one. Nothing here prints them.
set -eu

# Only what is committed on main is published.
branch="$(git rev-parse --abbrev-ref HEAD)"
if [ "$branch" != main ]; then
  echo "deploy: on $branch, deploy from main" >&2
  exit 1
fi
changes="$(git status --porcelain)"
if [ -n "$changes" ]; then
  echo "deploy: uncommitted changes, commit or remove them first:" >&2
  echo "$changes" >&2
  exit 1
fi

# What is published is the build, never the sources.
if [ ! -f app/dist/index.html ]; then
  echo "deploy: no app/dist/index.html, build first (./tradeoff build)" >&2
  exit 1
fi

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

exec pnpm exec wrangler pages deploy app/dist \
  --project-name "${PAGES_PROJECT:-tradeoffapp}" --branch main

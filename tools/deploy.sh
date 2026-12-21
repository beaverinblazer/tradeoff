#!/bin/sh
# Builds the checked-out main and publishes app/dist. Whatever build was there before is never
# published: the script builds for itself, after it has checked the checkout is clean. The
# Cloudflare token and account id come from the clone's gitignored .env, beside its git folder, so
# every worktree finds the same one. Nothing here prints them, and the build does not see them.
set -eu

# The build must not see a token the caller had exported either.
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID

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

common="$(git rev-parse --path-format=absolute --git-common-dir)"
env_file="$(dirname "$common")/.env"
if [ ! -f "$env_file" ]; then
  echo "deploy: no $env_file (it holds CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID)" >&2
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
  eval "$name=\$v"
done

# The build and its check come first, so what is published is the build of this commit.
pnpm --filter @tradeoff/app build
pnpm exec node tools/check-site.mjs

CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN" CLOUDFLARE_ACCOUNT_ID="$CLOUDFLARE_ACCOUNT_ID" \
  exec pnpm exec wrangler pages deploy app/dist \
  --project-name "${PAGES_PROJECT:-tradeoffapp}" --branch main

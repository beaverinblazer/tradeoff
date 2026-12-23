#!/bin/sh
# Checks, builds and publishes the checked-out main; with --dry-run it says what it would publish
# and sends nothing. Whatever build was there before is never published: the script builds for
# itself. The Cloudflare token and account id come from the clone's gitignored .env, beside its git
# folder, so every worktree finds the same one. Nothing here prints them, and neither the checks nor
# the build see them.
set -eu

# Nothing but the upload may see a token the caller had exported.
unset CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID

fail() {
  echo "deploy: $*" >&2
  exit 1
}

# A mistyped --dry-run must not publish.
dry=''
case "$#:${1:-}" in
  0:) ;;
  1:--dry-run) dry=yes ;;
  *) fail "unknown arguments: $* (only --dry-run)" ;;
esac

cd "$(git rev-parse --show-toplevel)"

# Only what is committed on main and joined on origin is published.
commit="$(git rev-parse HEAD)"

# The checkout is main at that commit with nothing uncommitted; asked again before the upload, as
# the checks and the build take long enough for someone to change it. The flag overrides a git
# setting that hides untracked files.
as_committed() {
  branch="$(git rev-parse --abbrev-ref HEAD)"
  [ "$branch" = main ] || fail "on $branch, deploy from main"
  changes="$(git status --porcelain --untracked-files=normal)"
  [ -z "$changes" ] || fail "uncommitted changes, commit or remove them first:
$changes"
  [ "$(git rev-parse HEAD)" = "$commit" ] || fail "main moved during the deploy, run it again"
}
as_committed
listed="$(git ls-remote origin refs/heads/main)" || fail "cannot read main on origin"
[ "${listed%%[[:space:]]*}" = "$commit" ] ||
  fail "main differs from origin/main, pull or push so that they match"

if [ -z "$dry" ]; then
  common="$(git rev-parse --path-format=absolute --git-common-dir)"
  env_file="$(dirname "$common")/.env"
  [ -f "$env_file" ] ||
    fail "no $env_file (it holds CLOUDFLARE_API_TOKEN and CLOUDFLARE_ACCOUNT_ID)"

  # The value of one KEY=value line, without quotes; the file is read, never run.
  value() {
    sed -n "s/^\(export \)\{0,1\}$1=//p" "$env_file" | tail -n 1 | tr -d "\"'\r"
  }

  for name in CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID; do
    v="$(value "$name")"
    [ -n "$v" ] || fail "$name is missing from $env_file"
    eval "$name=\$v"
  done
fi

# What goes online stays: a learner's progress names it. So the list has it before it is there.
pnpm exec node tools/live-ids.ts --check || fail "the list of ids is not up to date, nothing sent"

./tradeoff check || fail "the checks failed, nothing sent"

# The build and its check come after, so what is published is the build of this commit. The commit
# is written into it, to tell afterwards which build the live site serves.
pnpm --filter @tradeoff/app build
echo "$commit" >app/dist/version.txt
pnpm exec node tools/check-site.mjs
as_committed

project="${PAGES_PROJECT:-tradeoffapp}"

if [ -n "$dry" ]; then
  echo "deploy: dry run, for the Pages project $project"
  echo "commit: $(git log -1 --format='%H %s')"
  echo "files:"
  find app/dist -type f | sed 's|^app/dist/|  |' | LC_ALL=C sort
  echo "deploy: nothing sent"
  exit 0
fi

CLOUDFLARE_API_TOKEN="$CLOUDFLARE_API_TOKEN" CLOUDFLARE_ACCOUNT_ID="$CLOUDFLARE_ACCOUNT_ID" \
  pnpm exec wrangler pages deploy app/dist --project-name "$project" --branch main

# The upload can succeed and the site still serve something else; a new build takes a while to
# appear, so it is asked for up to ten times. The query keeps a cached answer out. The project's own
# address is asked, not the one learners use: the upload lands there, whatever other address leads to it.
url="https://$project.pages.dev/version.txt"
tries=1
while :; do
  served="$(curl -fsS --max-time 10 "$url?$commit")" || served=''
  [ "$served" != "$commit" ] || break
  if [ "$tries" -ge 10 ]; then
    last="$(printf '%s\n' "$served" | head -n 1 | cut -c 1-80)"
    fail "SENT, BUT NOT SEEN LIVE: $url does not serve $commit after $tries tries.
It last served: ${last:-nothing}
Open that address again later, or look at the project's deployments in Cloudflare.
Running the deploy again is safe."
  fi
  tries=$((tries + 1))
  sleep 6
done
echo "deploy: $url serves $commit"

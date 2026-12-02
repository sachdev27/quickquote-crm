#!/usr/bin/env bash
# The only way to production: every check runs on this machine, then remote D1 migrations, build and deploy.
# Needs `npx wrangler login` with the Cloudflare account that holds the tarko-crm database.
set -euo pipefail
cd "$(dirname "$0")"

major() { node -p 'process.versions.node.split(".")[0]' 2>/dev/null || echo 0; }
if [ "$(major)" -lt 22 ]; then
  for d in /opt/homebrew/opt/node/bin /opt/homebrew/bin /usr/local/opt/node/bin; do
    [ -x "$d/node" ] && PATH="$d:$PATH" && [ "$(major)" -ge 22 ] && break
  done
fi
[ "$(major)" -ge 22 ] || { echo "Need Node 22+ (have $(node -v)). Install it: brew install node" >&2; exit 1; }

# ship exactly what is on GitHub's main
[ "$(git rev-parse --abbrev-ref HEAD)" = main ] || { echo "Deploy from main (you are on another branch)." >&2; exit 1; }
[ -z "$(git status --porcelain --untracked-files=no)" ] || { echo "Commit or stash your changes first." >&2; exit 1; }
git pull --ff-only --quiet

npm ci --silent --no-audit --no-fund
npm run check
read -r -p "Deploy to PRODUCTION (applies remote D1 migrations)? [y/N] " ok
[ "$ok" = "y" ] || { echo "Cancelled."; exit 1; }
npm run deploy

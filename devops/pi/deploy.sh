#!/usr/bin/env bash
# Update the admin on the Pi to the latest main and restart it.
# Run on the Pi:  /srv/r-present/repo/devops/pi/deploy.sh
set -euo pipefail
export PATH=/opt/node/bin:$PATH
REPO=/srv/r-present/repo
CONTENT=apps/r-present-website/content

cd "$REPO"

# Content lives on the content branch, in a worktree the admin edits and
# publishes from. main's checkout has no content in it, so pulling code never
# touches her drafts, and drafts never block a deploy.
if [ ! -e "$CONTENT/.git" ]; then
  echo "== content worktree"
  git fetch --quiet origin content
  git worktree add "$CONTENT" content
fi

git pull --ff-only

echo "== website deps (astro sync, prettier, preview builds)"
(cd apps/r-present-website && npm ci --no-audit --no-fund)
# Regenerate the content schemas the admin's forms are built from, so new or
# changed fields show up after the restart below.
(cd apps/r-present-website && npx astro sync)

echo "== backend"
(cd apps/r-present-admin-backend && npm ci --no-audit --no-fund && npm run build)

echo "== admin SPA"
(cd apps/r-present-admin && npm ci --no-audit --no-fund && npm run build)

sudo systemctl restart r-present-admin-backend
echo "Deployed $(git rev-parse --short HEAD)"

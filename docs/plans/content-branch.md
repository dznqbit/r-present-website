# Content on its own branch

Status: built on `content-branch`, not yet cut over (2026-12-05).

## Why

Every admin publish was a commit on `main` ("Update 14 content entries"), mixed in
with code. On the Pi, the admin edited content inside the same checkout that
`deploy.sh` pulls code into, so drafts blocked deploys and the script had to
juggle restores around `git pull`.

## Design

- **`content` branch**: an orphan branch holding only `products/`, `markets/`,
  `projects/`, `pages/` (one `<sku>.json` per entry), plus a README and a tiny
  workflow. Split out of main's `apps/r-present-website/src/content` with
  `git subtree split`, so the content history is kept.
- **`main`**: code only. Schemas move to `src/content.config.ts`, and each
  collection uses `glob({ base: "./content/<collection>" })`. Ids still come
  from filenames, so skus, URLs and `reference()` are unchanged. The built site
  is byte-identical to before (apart from per-build random gallery ids).
- **Worktree**: `apps/r-present-website/content/` is a git worktree of
  `content` (gitignored). `npm run content:setup` creates it locally, and
  `deploy.sh` creates it on the Pi.
- **Deploys**: workflows only run from the pushed branch's own tree, so
  `content` carries `.github/workflows/deploy.yml`, which runs
  `gh workflow run deploy.yml --ref main`. `GITHUB_TOKEN` is allowed to trigger
  `workflow_dispatch`, so no secrets are needed. The deploy runs from `main`,
  which satisfies the `github-pages` environment's main-only branch policy.
  Main's deploy checks out `content` into place before building. It has a
  `pages` concurrency group, so back-to-back publishes queue up.
- **Admin backend**: git runs in the content worktree (`CONTENT_DIR`, default
  `<SITE_DIR>/content`), and Publish pushes to `content` (`PUBLISH_BRANCH`). The
  "published" ref is now `refs/r-present-admin/published-content`, so the old
  main-pointing ref can't be mistaken for it. Sync, conflict detection, discard
  and commit-on-the-side all work as before.
- **Pi**: `deploy.sh` is now just `git pull` and the builds. Drafts no longer
  block it.

Tested against a scratch bare origin: an edit, a remote edit to another entry
(synced down, then published on top), a conflicting remote edit (refused,
nothing pushed), Discard, and a preview build. The main checkout stayed clean
throughout.

## Cutover

Content edits pause for about 15 minutes.

1. **Ask her to publish or discard** anything pending in the admin, and to hold
   off editing until step 5.
2. **Create `content` on GitHub from the latest main.** Do this before merging,
   or main's deploy fails when it can't find the branch.
   ```sh
   git fetch origin
   git subtree split --prefix=apps/r-present-website/src/content origin/main -b content-fresh
   git checkout content-fresh
   git cherry-pick <"Make content its own branch" commit from the local content branch>
   git push origin content-fresh:content
   git checkout main && git branch -D content-fresh
   # point the local worktree at the pushed branch
   git -C apps/r-present-website/content checkout -B content origin/content
   ```
   The push runs the content branch's workflow, which runs (old) main's deploy.
   That's harmless.
3. **Merge the PR.** Main's deploy runs with the content checkout. Check
   https://r-present.com afterwards (see the November CNAME scare).
4. **Update the Pi.** Pull by hand first, because the old content files are
   modified in the working tree (publishes happened on the side) and the old
   `deploy.sh` would be replacing itself mid-run:
   ```sh
   ssh pi-hole 'cd /srv/r-present/repo &&
     git restore --source=HEAD --worktree -- apps/r-present-website/src/content &&
     git clean -fq -- apps/r-present-website/src/content &&
     git pull --ff-only && devops/pi/deploy.sh'
   ```
   `deploy.sh` creates the worktree and restarts the backend.
5. **Smoke test.** Make a trivial edit in the admin and publish it. Watch the
   content branch's "Deploy site" run, then main's "Deploy to GitHub Pages" run,
   then check the site. Then she can carry on.
6. Optional cleanup on the Pi:
   `git update-ref -d refs/r-present-admin/published`.

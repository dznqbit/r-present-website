# r-present-admin-backend

Small Node API (Hono) for [`r-present-admin`](../r-present-admin). It reads and writes
the site's content, a git worktree of the repo's `content` branch at
`apps/r-present-website/content/`, builds previews of
[`r-present-website`](../r-present-website), and publishes (commit + push to `content`,
which triggers the GitHub Pages deploy).

```sh
npm install
npm run dev     # http://localhost:8787/api/health
npm run build && npm start
```

## Environment

For local dev, put these in `.env` in this folder (gitignored); `npm run dev` loads it. See [.env.example](.env.example).

| Var        | Default                     | Purpose                                |
| ---------- | --------------------------- | -------------------------------------- |
| `PORT`     | `8787`                      | HTTP port                              |
| `SITE_DIR` | `../r-present-website`      | Site app we build and read schemas from |
| `CONTENT_DIR` | `<SITE_DIR>/content`     | Worktree of the `content` branch that we edit |
| `PREVIEW_DIR` | `<repo>/.preview`        | Where preview builds land               |
| `PREVIEW_PORT` | `8081`                  | Port the preview is served on (by nginx) |
| `PREVIEW_URL` | (unset) | Where the admin links to the preview, e.g. `https://preview.r-present.com`. Unset means this host on `PREVIEW_PORT` |
| `S3_BUCKET` | (unset) | Bucket for photos. Unset means photos are saved to `.uploads/` locally |
| `S3_REGION` | `us-west-2` | Bucket region (`auto` for Cloudflare R2) |
| `S3_ENDPOINT` | (unset) | S3-compatible endpoint instead of AWS, e.g. `https://<account-id>.r2.cloudflarestorage.com` for R2 |
| `S3_PREFIX` | (empty) | Key prefix, e.g. `dev/` on a laptop |
| `IMAGES_BASE_URL` | (empty) | Public base URL for photos, e.g. `https://images.r-present.com` |
| `LOCAL_UPLOAD_DIR` | `<repo>/.uploads` | Where photos go without S3 |
| `PUBLISH_REMOTE` | `origin`              | Remote Publish pushes to                 |
| `PUBLISH_BRANCH` | `content`             | Branch Publish pushes to                 |
| `PUBLISH_AUTHOR_NAME` | `R. Present Admin` | Commit author for published changes  |
| `PUBLISH_AUTHOR_EMAIL` | `admin@r-present.com` | Commit author email               |

## API

| Method | Path                                         | What                                                    |
| ------ | -------------------------------------------- | ------------------------------------------------------- |
| GET    | `/api/health`                                | Liveness + which site dir is being edited               |
| GET    | `/api/collections`                           | Collection names + JSON Schemas                         |
| GET    | `/api/collections/:collection/entries`       | All entries (`{ id, data }`) in a collection            |
| PUT    | `/api/collections/:collection/entries/:id`   | Validate + overwrite an existing entry (400 w/ `errors`) |
| POST   | `/api/collections/:collection/entries`       | Create an entry from `{ id, data }` (400 if the id is taken) |
| DELETE | `/api/collections/:collection/entries/:id`   | Delete an entry's file (goes live on the next publish)  |
| GET    | `/api/preview`                               | Preview build status (`none`/`building`/`ready`/`failed`, `stale`) |
| POST   | `/api/preview`                               | Start a preview build (no-op if one is running)         |
| POST   | `/api/uploads?collection=…`                  | Upload a photo (multipart `file`). It's resized, rotated, stripped of EXIF/GPS, stored, and its URL returned |
| GET    | `/api/media/*`                               | Locally stored photos (dev only, when S3 isn't configured) |
| GET    | `/api/changes`                               | Saved content entries that differ from what's published |
| GET    | `/api/publish`                               | Publish status (`idle`/`publishing`/`published`/`failed`) |
| POST   | `/api/publish`                               | Start publishing (no-op if one is running)              |

Schemas come from the JSON Schema files Astro generates in the site's `.astro/collections/`
(the backend runs `astro sync` if they're missing), so the site's `src/content.config.ts`
is the single source of truth. Saved files are formatted with the site's own Prettier and
keep their existing key order, so diffs only show real changes.

## Publishing

`POST /api/publish` puts a commit on top of the latest `origin/content` and pushes it. The
`content` branch's own workflow then runs main's deploy workflow. All git commands run in the
content worktree. Publishing doesn't depend on what the worktree has checked out, and it never
touches the worktree's index or HEAD.

1. **Sync.** Fetches `content` into a side ref. Content files changed on GitHub since the last
   publish are copied into the working tree. If the same file was also edited here and the
   two versions differ, it stops with a conflict and changes nothing. Retrying keeps refusing
   until someone resolves it.
2. **Build.** Runs `astro build`, or reuses the preview if it already matches the saved content.
   A failing build blocks the publish.
3. **Commit + push.** Builds the commit's tree in a throwaway index (latest `content` + the
   worktree's `<collection>/*.json` files), runs `commit-tree`, then pushes without force.
4. Records the pushed commit in `refs/r-present-admin/published-content`. That's a private ref, so a
   stray `git fetch`/`git pull` can't move it and hide a conflict. `/api/changes` diffs
   against it.

Saves return 409 while a publish is running.

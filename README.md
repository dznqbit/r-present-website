# R. Present site content

This branch holds only the site's content: one JSON file per entry, named by
its sku, in `products/`, `markets/`, `projects/` and `pages/`. The code lives on
`main`, which reads these files from a git worktree of this branch at
`apps/r-present-website/content/`.

The admin commits here when she clicks Publish. Every push runs main's deploy
workflow (see `.github/workflows/deploy.yml`).

Schemas are in `apps/r-present-website/src/content.config.ts` on `main`.

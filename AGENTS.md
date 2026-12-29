# YASHIL project workflow

This repository is a public, non-commercial design preview. Orders are demo-only and no personal data is sent or collected. Keep the agreed UX, existing user-owned scene and licensed demo media; never publish private input images, credentials, Figma access links, private briefs, local paths, or unrelated files. The temporary GLB is for prototype review, not approved for commercial use. Keep the original local reference files untracked.

## Git and preview publication

The owner authorized automatic publication of completed, verified YASHIL frontend passes to the project's `main` branch at `https://github.com/zingleoff/YASHIL-3D.git`. The initial deployment is coordinated by the owner/assistant; do not interleave with an unfinished first deployment. After initial setup:

- For each requested and completed stage, inspect Git status and diff. Test relevant browser behavior and run `npm run build -- --base /YASHIL-3D/`. Do not push an incomplete or failed stage.
- Stage only the intended reviewed code/media; preserve ignore rules and do not stage secrets or private source material. Commit with a descriptive message and push to the configured origin main. Do not force push or rewrite history, change repository visibility, publish to another destination, or expose private data.
- GitHub Actions builds and deploys main automatically to `https://zingleoff.github.io/YASHIL-3D/`. Check the run result and confirm the preview is reachable. A push alone is not deployment.
- Keep the stage's local Markdown brief current; do not publish internal drafts or private Figma links. Preserve a clear record of what is approved vs experimental. No backend, paid credits or real submissions unless separately authorized.

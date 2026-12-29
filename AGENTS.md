# YASHIL project workflow

This repository is a public, non-commercial design preview. Orders are demo-only and no personal data is sent or collected. Keep the agreed UX, existing user-owned scene and licensed demo media; never publish private input images, credentials, Figma access links, private briefs, local paths, or unrelated files. The temporary GLB is for prototype review, not approved for commercial use. Keep the original local reference files untracked.

## Git and preview publication — owner's latest instruction (29 December 2026)

**Do not commit, push, publish, or otherwise upload changes to GitHub unless the owner explicitly requests publication for that particular reviewed revision.** This supersedes the earlier automatic push permission. Normal development and verification are local only. Do not treat completion or approval of a visual experiment as approval to push.

When the owner explicitly authorizes publication:
- Inspect Git status and diff. Test relevant browser behavior and run npm run build -- --base /YASHIL-3D/. Do not upload an incomplete or failed stage.
- Stage only intended reviewed code/media; preserve ignore rules; never stage secrets or private source material. Commit with a descriptive message and push to configured origin main at https://github.com/zingleoff/YASHIL-3D.git. No force push or rewrite history, repo visibility changes, other destinations, or private-data exposure.
- GitHub Actions already builds and deploys a push to main automatically to https://zingleoff.github.io/YASHIL-3D/. Keep the existing workflow; verify the run and preview. No push means no change to the public site.
- Keep the stage's local Markdown brief current; do not publish internal drafts or private Figma links. Clearly record approved vs experimental. No backend, paid credits or real submissions unless separately authorized.

## Small visual changes

Conserve the owner's Codex usage. For a small visual change, make a focused diff, one targeted browser/control check and one build if needed. Do not repeatedly inspect many screenshots or sweep unrelated routes. Expand tests for substantive logic changes, accessibility failures or real regressions, not for each small cosmetic iteration. Stop for owner review after a useful check.

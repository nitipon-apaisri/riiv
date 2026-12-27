---
description: Release a tested candidate from stage to main, tag it and merge back. Local only.
argument-hint: <X.Y.Z>
---

Release `$ARGUMENTS`. Follow "Release" in `docs/RELEASING.md`; use the `releaser` subagent.

Change nothing, and say why, when:

- `$ARGUMENTS` is not `X.Y.Z`, or the tree is not clean.
- `stage` is not at a `vX.Y.Z-rc.N` tag (`git describe --exact-match --tags stage`), or that tag is not on GitHub.
- `develop` has commits that `stage` lacks (`git log --no-merges stage..develop`).
- `vX.Y.Z` already exists, locally or on GitHub.

Never push. End with the push command for the owner.

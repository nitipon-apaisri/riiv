---
description: Cut a release candidate on stage (checks, version X.Y.Z-rc.N, merge, tag). Local only.
argument-hint: <X.Y.Z>
---

Cut a candidate for version `$ARGUMENTS`. Follow "Candidate" in `docs/RELEASING.md`; use the `releaser` subagent.

Change nothing, and say why, when:

- `$ARGUMENTS` is not `X.Y.Z`, or the tree is not clean.
- `develop` has nothing that `stage` lacks (`git log stage..develop` is empty).
- A check fails, `CHANGELOG.md` has no entry for the version, or the manual or README no longer matches the app.

N is 1 more than the highest `vX.Y.Z-rc.*` tag, local or on GitHub. Never push. End with the push command for the owner.

# Release procedure

1. Work only in `waqas-rashid1/deskburrow`. Verify authentication identity before remote writes; never commit credentials.
2. Run `npm ci`, `npm test`, `npm run build`, browser checks, and native desktop checks.
3. Run `npm audit` and inspect dependency changes. Keep the lockfile and patched overrides together. Test packaging after changing transitive build tools.
4. Verify actual installed provider versions with the compatibility checklist. Record unsupported modes.
5. Build and smoke-test packages on each advertised OS. Test graceful exit, tray reopening, first connection, removal, privacy, and update-over-existing-install behavior.
6. Add signing/notarization credentials through CI secrets when available. Do not put signing material in the repo.
7. Publish preview builds as pre-releases with known limitations. Do not remove PREVIEW labels until qualification gates pass.
8. Publish artifact checksums and release notes. No automatic update channel is implemented.

Current milestone: original Electron desktop preview. The planning document includes later worktree grouping, broader OS/environment support, and other features not yet implemented. Repository availability does not make those features complete.

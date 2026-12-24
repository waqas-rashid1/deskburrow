# Release procedure — 0.3.0

Work only in `waqas-rashid1/deskburrow`. Never put account tokens or signing material into the repository.

## Checks and unsigned previews

`Checks` runs unit/build/audit checks plus native Electron Workbench tests on Linux, Windows and macOS Intel. Linux uses Xvfb. The Workbench harness uses an isolated protocol peer and private temporary settings; it does not certify real provider accounts or OS sandbox enforcement.

The manual `Preview packages` workflow builds AppImage/deb, NSIS, and DMG/ZIP artifacts. These are explicitly unsigned previews. Use them for platform testing, not the stable update channel.

## Signed draft releases

The manual `Signed release draft` workflow builds all platforms, requires signing on Windows/macOS, notarizes macOS, produces SHA-256 manifests, and creates a GitHub **draft** release only after every build succeeds. Configure the repository `release` environment with deployment reviewers and these secrets:

- `WIN_CSC_LINK`, `WIN_CSC_KEY_PASSWORD`: supported Windows signing certificate and password.
- `MAC_CSC_LINK`, `MAC_CSC_KEY_PASSWORD`: Apple Developer ID application certificate and password.
- `APPLE_ID`, `APPLE_APP_SPECIFIC_PASSWORD`, `APPLE_TEAM_ID`: notarization credentials. Use a dedicated account/app-specific credential.

The preflight exits if credentials are missing; electron-builder must still complete actual signing/notarization. No signed release has been produced merely by adding this workflow. Apple Silicon builds and qualification require extending the runner/architecture matrix; current macOS target is Intel.

Before publishing the draft, verify installed packages on supported OS versions, actual provider versions, Authenticode/Gatekeeper behavior, sandbox enforcement, update-over-existing-install, tray/quit behavior, approvals, reconnection and privacy. Inspect updater metadata, checksums, dependency licenses and release notes. Record any failures and keep the preview label while qualification is incomplete.

## Updates

Workbench has explicit Check, Download, and Install/restart controls using electron-updater and the fixed `waqas-rashid1/deskburrow` GitHub feed. Automatic downloading and install-on-quit are disabled. Installation is blocked while agents are active. Draft releases are not offered to users. Signed Windows/macOS releases must retain their signing identity; Linux AppImage uses its release metadata/checksums. Deb packages use the system package installation path rather than an assumed AppImage update path.

Updates cannot be qualified until a published source version and newer candidate exist. The machinery is implemented; an end-to-end signed update remains a release gate.

## Linux sandbox

Release launchers never append `--no-sandbox`. The deb installer uses electron-builder's standard user-namespace/AppArmor/SUID sandbox installation support. Install and verify it on a clean supported distribution; adding a deb target does not prove enforcement. Do not change global host sandbox policy automatically. The previously approved local unpacked preview may still require its explicit temporary Chromium exception on this host; it is not a shipping default and does not change provider workspace permissions.

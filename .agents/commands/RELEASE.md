# Release New Version

## Overview

Increment the version in `app.json` and trigger EAS cloud builds for both iOS and Android. EAS automatically increments the native build number (`buildNumber` / `versionCode`) via `"appVersionSource": "remote"` in `eas.json`.

## Steps

1. **Read current version** from `app.json`
2. **Increment patch version** (e.g., `1.1.5` → `1.1.6`) in `app.json`
3. **Run both builds in parallel** (non-interactive, no submit):
   ```bash
   eas build --platform all --profile production --non-interactive
   ```
4. **Monitor progress** — EAS prints live links for each build:
   - Android: `https://expo.dev/accounts/dnnypck/projects/walkabout-scorecard/builds/<id>`
   - iOS: `https://expo.dev/accounts/dnnypck/projects/walkabout-scorecard/builds/<id>`

## Prerequisites

- EAS CLI installed and authenticated (`npm install -g eas-cli` / `eas login`)
- `eas.json` production profile configured (already set up in this repo)

## Important Notes

- `"appVersionSource": "remote"` in `eas.json` means EAS manages native build numbers — do **not** manually edit `buildNumber` or `versionCode`
- Only the marketing version string in `app.json` (`"version"`) is manually bumped
- Do **not** use `--auto-submit` unless you are ready to push to App Store / Google Play
- Builds run on EAS remote servers and typically take 10–20 minutes
- After builds finish, submit manually if needed:
  ```bash
  eas submit --platform ios
  eas submit --platform android
  ```

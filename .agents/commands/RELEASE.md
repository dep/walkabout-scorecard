# Release New Version

## Overview

Create a new release for both iOS and Android by incrementing the version in `app.json` and running EAS builds with automatic submission to the app stores.

## Steps

1. **Read current version** from `app.json`
2. **Increment patch version** (e.g., `1.0.0` → `1.0.1`)
3. **Update `app.json`** with the new version
4. **Commit the version bump** with message: `chore: bump version to X.Y.Z`
5. **Build and submit iOS release:**
   ```bash
   eas build --platform ios --profile production --auto-submit
   ```
6. **Build and submit Android release:**
   ```bash
   eas build --platform android --profile production --auto-submit
   ```

## Prerequisites

- EAS CLI must be installed and authenticated (`npm install -g eas-cli`)
- User must be logged in to EAS (`eas login`)
- App store credentials must be configured in EAS

## Important Notes

- The production profile in `eas.json` has `autoIncrement: true`, which automatically handles native build numbers
- Only the JavaScript version in `app.json` is manually incremented
- Both builds will run in parallel after the version bump is committed
- The `--auto-submit` flag automatically submits successful builds to the App Store and Google Play

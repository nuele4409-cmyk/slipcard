# Slipcard launch checklist

What's already done in the code, and the steps that need your accounts. Work top to bottom: each step unblocks the next.

## Done in the project

- App icon, Android adaptive and monochrome icons, splash screen and favicon (`assets/`, redraw with `node scripts/render-icons.js`).
- `eas.json` with `development`, `preview` and `production` build profiles; `expo-dev-client` installed.
- RevenueCat keys read from `EXPO_PUBLIC_REVENUECAT_IOS_KEY` and `EXPO_PUBLIC_REVENUECAT_ANDROID_KEY` (see `src/config.ts`). Without keys the app runs as "not Pro" and the paywall shows reference prices.
- Export backup **and** Restore from backup (Settings → Backup & export).
- Sample data only appears in development builds.
- Privacy policy draft: `docs/privacy-policy.md`.

## 1. Decide the permanent identifiers

These can't change after the first store upload.

- [x] **Bundle ID / package name.** `bignifs.slipcard` for both iOS and Android.
- [ ] **App name** on the home screen: currently "Slipcard" (`app.json` → `name`).

## 1b. First TestFlight build (one time, from any computer)

Apple only lets Expo create the signing certificate after you sign in to your
Apple Developer account in a terminal, so this one step needs a computer
(Windows, Mac or Linux). Everything after it can run from Claude's cloud
session while you are on your phone.

- [ ] Add an Expo access token to the cloud session (Network secret for `api.expo.dev`, `Authorization: Bearer …`), so Claude can link the project with `eas init`.
- [ ] On the computer, in the project folder:
  ```bash
  npm install
  ```
  ```bash
  npx eas-cli login
  ```
  ```bash
  npx eas-cli build -p ios --profile production --auto-submit
  ```
  Sign in to Apple when asked, let EAS generate the certificate and profile, let it create the app in App Store Connect, and say yes to setting up an App Store Connect API key for submissions.
- [ ] When the build lands in TestFlight (about 30 to 60 minutes), install the TestFlight app on your iPhone and tap Install.
- [ ] Later builds: `npx eas-cli workflow:run testflight.yml` (see `.eas/workflows/testflight.yml`). Claude can run this for you from a cloud session.

## 2. Expo account and first development build

You need a free account at expo.dev.

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest init
```

`init` links the project and adds an `extra.eas.projectId` to `app.json`.

```bash
npx eas-cli@latest build --platform android --profile development
```

Install the build on your phone from the link EAS gives you, then run `npx expo start` and open the project in that app instead of Expo Go. iOS needs a paid Apple Developer account ($99/year) before you can build for a device.

## 3. RevenueCat

- [ ] Create the subscription products in App Store Connect and Google Play Console: one yearly, one monthly.
- [ ] In RevenueCat, create a project, add both apps, import the products.
- [ ] Create an entitlement with identifier **`pro`** (the code expects exactly this) and attach both products.
- [ ] Create an offering marked **Current**, with an **Annual** and a **Monthly** package.
- [ ] Copy the public SDK keys (they start with `appl_` and `goog_`) into EAS:

```bash
npx eas-cli@latest env:set --name EXPO_PUBLIC_REVENUECAT_IOS_KEY --value appl_xxx --environment development --environment preview --environment production --visibility plaintext
```

```bash
npx eas-cli@latest env:set --name EXPO_PUBLIC_REVENUECAT_ANDROID_KEY --value goog_xxx --environment development --environment preview --environment production --visibility plaintext
```

These public keys are designed to live inside the app, so plaintext is fine. If `env:set` only accepts one `--environment` at a time, run it once per environment.

- [ ] Rebuild the development build (step 2) and test with a sandbox / licence-tester account:
  - [ ] buy yearly, then check Charcoal and Monochrome unlock and the "Made with Slipcard" line disappears
  - [ ] delete and reinstall, then Restore purchases
  - [ ] cancel in the store's subscription settings, then confirm Pro ends when it expires

## 4. Privacy policy

- [ ] Fill in the `[bracketed]` parts of `docs/privacy-policy.md`.
- [ ] Publish it at a public URL (your website, Notion, GitHub Pages…). Both stores require the link.

Store privacy answers that match the policy:

- **Apple App Privacy:** Purchases → Purchase History, *not* linked to the user's identity, used for App Functionality. No tracking. Nothing else collected.
- **Google Data safety:** collects Purchase history (app functionality, not shared). Data is encrypted in transit; users can't request deletion from you because nothing is stored on your servers. Say "No" to sharing.

## 5. Store listings

- [ ] Screenshots (6.7" iPhone and a phone for Google Play). Take them from a build with sample data loaded.
- [ ] Short and full descriptions, keywords, category (Business or Finance), support URL, support email.
- [ ] Age rating questionnaire (no objectionable content).

## 6. Production builds and submission

```bash
npx eas-cli@latest build --platform all --profile production
```

```bash
npx eas-cli@latest submit --platform android --latest
```

```bash
npx eas-cli@latest submit --platform ios --latest
```

Release to internal testing / TestFlight first, test purchases once more, then promote.

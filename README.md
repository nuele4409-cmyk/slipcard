<p align="center">
  <img src="assets/icon.png" width="96" alt="Slipcard app icon">
</p>

<h1 align="center">Slipcard</h1>

<p align="center">
  Branded invoices and receipts for small and big businesses, sent on WhatsApp in seconds.
</p>

<p align="center">
  <img src="docs/screenshots/1-home.png" width="200" alt="Home: money collected, unpaid and recent documents">
  <img src="docs/screenshots/2-new-receipt.png" width="200" alt="New receipt: client, currency and line items">
  <img src="docs/screenshots/3-preview.png" width="200" alt="Preview: a receipt ready to share on WhatsApp">
  <img src="docs/screenshots/4-brand.png" width="200" alt="Slipcard Pro: logo, signature and themes">
</p>

## Why

From market stalls to growing companies, sales happen on WhatsApp, but receipts are handwritten, screenshotted or skipped. Customers can't tell what's genuine, owners lose track of who still owes, and invoicing tools are built for accountants.

Slipcard turns a sale into a professional invoice or receipt in about ten seconds and shares it straight into the chat. No sign-up, works offline, and everything stays on the phone.

## How it works

1. **Set up once:** business name, phone, logo and payout details (bank account, IBAN or payment link).
2. **Create:** tap *New receipt* (already paid) or *New invoice* (asking for payment), pick the customer and add items. Discounts and tax are calculated for you.
3. **Share:** send it to WhatsApp as a PDF or image in one tap. When an invoice is paid, hold *Mark paid*.

Slipcard is not a bank and never moves money: your payout details are printed on invoices so customers know where to pay you.

## Features

- Invoices and receipts with quantities, discounts, VAT and automatic numbering
- Share as PDF or image, or save to Photos
- 27 currencies, with a Home dashboard of what's collected, unpaid and overdue
- One-tap *Copy* of payment details for customers
- Clients with history, *Quick-bill* for regulars, and saved items
- Five document themes, logo, signature and a *Verified* mark (Pro)
- Backup to a file and restore on a new phone
- Dark mode, offline use, screen-reader labels and Reduce Motion support

## Tech stack

| Layer | Technology |
| --- | --- |
| App | Expo SDK 58, React Native 0.88, TypeScript, Expo Router |
| Data | SQLite on the device (expo-sqlite) with Drizzle ORM; no backend |
| Documents | HTML templates rendered to PDF (expo-print) and images |
| Motion | React Native Reanimated 4 |
| Subscriptions | RevenueCat |
| Builds | EAS Build, EAS Submit, Expo Workflows |

## Running it

Requires Node.js 22.13 or later.

```bash
npm install
```

Open it in Expo Go on your phone (scan the QR code it prints):

```bash
npx expo start --go
```

Or in a browser:

```bash
npm run web
```

In development builds, **Settings** has two developer-only options: *Load sample data* and *Reset app* (erases everything and shows onboarding again). Neither appears in store builds.

### Checks

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm test
```

## Project structure

```
src/
  app/          Screens (Expo Router): tabs, builder, preview, paywall, onboarding
  components/   UI kit, motion kit, Home cards, client sheet
  db/           SQLite schema, migrations, queries, sample data
  document/     Invoice and receipt rendering (HTML, PDF, image)
  lib/          Money, dates, currencies, backup, purchases
  templates/    Document themes
  theme/        Colour, type and spacing tokens
docs/           Launch checklist and privacy policy draft
.eas/workflows/ iOS build and TestFlight workflow
```

## Status

Feature-complete and preparing for TestFlight and Google Play testing. See [docs/launch-checklist.md](docs/launch-checklist.md) for the remaining steps.

## License

Copyright (c) 2026 nuele4409-cmyk. All rights reserved. The code is public to view; reuse needs written permission. See [LICENSE](LICENSE).

# Slipcard: art direction (v2, global fintech)

Slipcard follows the **Studio Design System** structure: hero number, grouped rows, floating
dock, one verb per alert. v2 replaces the "premium stationery" layer with a bespoke global
fintech aesthetic. This file is the per-app layer: what makes Slipcard *Slipcard*.

### Slipcard: WhatsApp-ready invoice & receipt maker
- **Job:** let small businesses create a branded invoice or receipt in about 10 seconds, in
  any of their clients' currencies, and send it on WhatsApp, with no account.
- **Audience & context:** tailors, fabric sellers, caterers and event halls in Lagos, with
  clients in London, New York and Brussels. Owners use mid-range Android phones (360 × 800 is
  common) and iPhones, mid-sale, sometimes offline.
- **Personality:** precise, calm, international. **Not:** template-y, decorative, loud.
- **References:** Mercury, Wise and Revolut Business for the money typography. Linear for the
  restraint: hairlines, not shadows.

## Foundations

- **Type:** one grotesque, **Inter**. No serif and no mono anywhere.
  - Major titles: 24 / 30 SemiBold at −0.02em (`Heading/Screen`).
  - Display: 28–44 SemiBold at −0.025 to −0.03em.
  - Status: 12 Medium (`Label/Status`). Micro caps: 10 SemiBold, uppercase, +6%.
  - **Tabular figures are mandatory** for amounts, quantities, dates, document IDs, bank and
    tax numbers. In code: `fontVariant: ['tabular-nums']`. In Figma, toggle *Tabular numbers*
    on each text style. The Figma plugin API cannot set this, so it is a manual step.
- **Colour:**

  | Token | Value |
  | --- | --- |
  | Canvas | `#F7F6F2` |
  | Surface | `#FFFFFF` |
  | Hairline | `#E6E4DD`, 1px, which replaces shadows |
  | Strong border | `#D3D0C7` |

  - Semantic colours are reserved for 6px status dots and primary actions.

    | Tone | Light | Dark |
    | --- | --- | --- |
    | Emerald (positive) | `#0F7B53` | `#3FBF86` |
    | Amber (warning) | `#B26A00` | `#E0A040` |
    | Crimson (danger) | `#C0362C` | `#F0675C` |

  - Alert banner: `#FBF7EC` with a warm `#EADFC3` border.
- **Radii:**

  | Radius | Used for |
  | --- | --- |
  | 16 | Cards and grouped lists |
  | 12 | Buttons, fields and the document |
  | 8 | Chips, and the alert banner's CTA |
  | 10 | Icon buttons |
  | 20 | Sheets |

- **Elevation:** none on cards or sheets. Only the floating dock and FAB keep a soft
  6 / 20 / 6% shadow.
- **Icons:** Lucide at 1.75 stroke, sized 16, 20 or 22. The WhatsApp glyph is used on the
  share action only.

## Money and i18n

- **Currencies:** NGN ₦, USD $, GBP £, EUR €, CAD C$ and AED. Decimals are rendered in
  `ink.muted`.
- **Base currency:** NGN. Home and Clients totals roll up to it. A foreign row shows its
  billed amount, with "≈ ₦…" at the rate on the day it was paid.
- **Tax line:** the label and rate are editable: VAT 7.5%, GST, Sales Tax, "VAT 0% · Export",
  or "Reverse charge".
- **Tax IDs:** optional on both merchant and client (TIN, VAT No., EIN).
- **Pay to / Paid to rails:**
  - Local bank (account + bank, or sort code)
  - IBAN + SWIFT/BIC
  - Payment link (Stripe, Wise, PayPal, Paystack)
- **Currency selector:** 32px chips at radius 8. The active chip is ink-filled, and the
  currency symbol is muted.

## Document component (Invoice & Receipt)

- A flat card at 12px radius with a 1px rule. No torn edge and no shadow.
- **Light identity header:** the whole card is white `#FFFFFF`, with no colour block.
  - A 3px brand-accent bar runs along the top edge.
  - A 44px circular **Merchant Logo** with a 1px `#E6E4DD` border. It has two styles: Emblem
    (the uploaded mark) and Monogram ("AF" initials, the fallback).
  - Business name in SemiBold ink, then location · phone and TIN in muted text.
  - A 1px hairline, then "Invoice" or "Receipt" (24 SemiBold, −0.02em) on the left and the
    tabular document ID on the right, sharing a baseline.
- **Themes:** the theme now tints only the accent bar, the emblem and the monogram:

  | Theme | Accent |
  | --- | --- |
  | Default Light | `#34426A` |
  | Forest Green | `#1E6A55` |
  | Charcoal | `#45423D` |
  | Terracotta | `#BA5B3D` |
  | Monochrome | `#2B2B2B` |

- **Signature slot:** sits above the footer rule, behind the "Show signature" boolean.
  - Left: the ink signature (A. Olumide), a hairline, then the "AUTHORISED SIGNATURE" micro
    caps.
  - Right, on receipts only: a VERIFIED mark (a 30px ring with badge-check) and a short
    hash, `7F3A · 9C21`.
- **On screens:** document previews use the `Elevation/Paper` shadow (y2, blur 8, 4%) with a
  1px `#E6E4DD` hairline. The warm glow is a faint ambient lift at 55% opacity, not a
  saturated blur.
- **Status:** a 6px dot and uppercase micro type, with no pill.
- **Total:** no filled box. Full-width hairlines above and below frame it, with generous
  padding.
- **Receipt:** a minimal geometric PAID seal (an octagon with a check), next to the payment
  reference and settlement details.
- **Variants:** Type (Invoice/Receipt) × Rail (Local bank / IBAN · SWIFT / Payment link).
  "Show tax IDs" is a boolean.

## Screens

| Screen | Hero |
| --- | --- |
| Home | "Collected in December · NGN": ₦1,284,500.00 with bars and a today dot |
| Home (empty) | "Your first receipt, in ten seconds." One CTA, no FAB until the first document exists |
| Builder | Currency chips, client tax ID, an editable tax row, and the "Total due · NGN" sheet |
| Docs | Status and currency chips, with foreign rows shown as "≈ ₦" |
| Clients | "Owed to you · NGN", plus a directory showing billing currency and tax ID |
| Settings | Payout methods (GTBank · Wise IBAN · Paystack link); Currency & tax |

## Content bible

- **Today:** Mon 7 Dec 2026.
- **Merchant:** Ade Fabrics & Tailoring, Lekki, Lagos, TIN 12345678-0001.
- **Clients:**

  | Client | Currency | Tax ID |
  | --- | --- | --- |
  | Mrs. Bisi Adeyemi | NGN | TIN 20945117-0001 |
  | Kola Stores Ltd | NGN | TIN 18234411-0001 |
  | Ngozi Eze | GBP | Wise UK 23-14-70 |
  | Harlem Bridal Co. | USD | EIN 84-2917365 |
  | Maison Adaeze SARL | EUR | VAT BE0712.345.678 |
  | Amaka Obi, Tunde & Sons, Grace Event Hall, Chidi Okafor | NGN | |

- **Hero invoice INV-0012:**

  | Line | Amount |
  | --- | --- |
  | Ankara fabric (6 yards), 2 × ₦12,500 | ₦25,000.00 |
  | Agbada tailoring | ₦18,000.00 |
  | Embroidery & buttons | ₦3,500.00 |
  | Less 10% discount | −₦4,650.00 |
  | Plus VAT at 7.5% | ₦3,138.75 |
  | **Total** | **₦44,988.75** |

- **Global examples:**
  - INV-0014 to Ngozi Eze: £1,170.00, VAT 0% · Export, sort code.
  - INV-0015 to Maison Adaeze SARL: €2,200.00, reverse charge, IBAN.
  - RCT-0029 from Harlem Bridal Co.: $160.00, paid by Stripe · Visa 4242.
- **Unpaid:** ₦186,400 across 4 invoices.

  | Invoice | Client | Amount | Due |
  | --- | --- | --- | --- |
  | INV-0012 | Bisi | ₦44,988.75 | 14 Dec |
  | INV-0011 | Tunde & Sons | ₦62,300 | 11 Dec |
  | INV-0009 | Grace Event Hall | ₦60,611.25 | 12 Dec |
  | INV-0010 | Amaka | ₦18,500 | 2 days overdue |

- **December collected:** ₦1,284,500.00.
  - Daily figures: 182,000 · 96,500 · 241,300 · 318,200 · 326,500 · 0 · 120,000.
  - This includes £150 (RCT-0030) and $160 (RCT-0029).
- **Long-name edge case:** *Adebayo Olumide Fashion House & Bespoke Tailoring Ltd*.

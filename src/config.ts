/**
 * Product-level switches. Rename the app or retune the free tier here.
 */
export const APP_NAME = 'Slipcard';

/** Width of the exported PNG in physical pixels (360dp layout × 3). */
export const PNG_EXPORT_WIDTH_PX = 1080;
/** Logical width the receipt card is laid out at. */
export const RECEIPT_LAYOUT_WIDTH = 360;

/** A4 at 72 PPI, which is what expo-print expects. */
export const A4 = { width: 595, height: 842 } as const;

export const FREE_TIER = {
  /** Default Light, Forest Green and Terracotta are free; Charcoal and Monochrome need Pro. */
  freeTemplateIds: ['default', 'forest', 'terracotta'] as string[],
  /** Free exports carry a small "Made with" line at the bottom. */
  showMadeWithFooter: true,
};

/** RevenueCat entitlement identifier configured in the RevenueCat dashboard. */
export const PRO_ENTITLEMENT = 'pro';

export const RC_KEYS = {
  ios: process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ?? '',
  android: process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ?? '',
};

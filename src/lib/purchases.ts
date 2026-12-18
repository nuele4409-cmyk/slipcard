import { useEffect, useState } from 'react';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo, type PurchasesPackage } from 'react-native-purchases';

import { PRO_ENTITLEMENT, RC_KEYS } from '@/config';

/**
 * RevenueCat wrapper. Without an API key (web, local dev) everything reports
 * "not Pro" and purchases are unavailable; the paywall still renders with the
 * reference prices so the flow can be reviewed.
 */
const apiKey = Platform.OS === 'ios' ? RC_KEYS.ios : Platform.OS === 'android' ? RC_KEYS.android : '';
let configured = false;

export function purchasesAvailable() {
  return Boolean(apiKey);
}

export function configurePurchases() {
  if (configured || !apiKey) return;
  Purchases.configure({ apiKey });
  configured = true;
}

const isPro = (info: CustomerInfo) => Boolean(info.entitlements.active[PRO_ENTITLEMENT]);

let current = false;
const listeners = new Set<(v: boolean) => void>();
function set(v: boolean) {
  current = v;
  for (const l of listeners) l(v);
}

export function usePro(): boolean {
  const [pro, setPro] = useState(current);
  useEffect(() => {
    listeners.add(setPro);
    if (configured) {
      Purchases.getCustomerInfo()
        .then((i) => set(isPro(i)))
        .catch(() => {});
      Purchases.addCustomerInfoUpdateListener((i) => set(isPro(i)));
    }
    return () => {
      listeners.delete(setPro);
    };
  }, []);
  return pro;
}

/**
 * A store plan. `perMonth` is the price per month as the store formats it,
 * so yearly and monthly can be compared like for like; `amount` is the raw
 * price, used to work out the yearly saving.
 */
export type Plan = { id: 'yearly' | 'monthly'; price: string; perMonth: string; amount: number; pkg: PurchasesPackage | null };

/** Store prices when available, otherwise the reference prices from the design. */
export async function loadPlans(): Promise<Plan[]> {
  const fallback: Plan[] = [
    { id: 'yearly', price: '₦14,999', perMonth: '₦1,250', amount: 14999, pkg: null },
    { id: 'monthly', price: '₦2,099', perMonth: '₦2,099', amount: 2099, pkg: null },
  ];
  if (!configured) return fallback;
  try {
    const o = await Purchases.getOfferings();
    const cur = o.current;
    if (!cur?.annual || !cur.monthly) return fallback;
    const y = cur.annual.product;
    const m = cur.monthly.product;
    return [
      { id: 'yearly', price: y.priceString, perMonth: y.pricePerMonthString ?? y.priceString, amount: y.price, pkg: cur.annual },
      { id: 'monthly', price: m.priceString, perMonth: m.priceString, amount: m.price, pkg: cur.monthly },
    ];
  } catch {
    return fallback;
  }
}

/** Whole-percent saving of yearly over twelve months, or 0 when it isn't meaningful. */
export function yearlySaving(plans: Plan[]): number {
  const y = plans.find((p) => p.id === 'yearly');
  const m = plans.find((p) => p.id === 'monthly');
  if (!y || !m || m.amount <= 0) return 0;
  const pct = Math.round((1 - y.amount / 12 / m.amount) * 100);
  return pct >= 5 ? pct : 0;
}

export async function buy(plan: Plan): Promise<boolean> {
  if (!plan.pkg) throw new Error('PurchasesUnavailable');
  const { customerInfo } = await Purchases.purchasePackage(plan.pkg);
  const ok = isPro(customerInfo);
  set(ok);
  return ok;
}

export async function restore(): Promise<boolean> {
  if (!configured) throw new Error('PurchasesUnavailable');
  const ok = isPro(await Purchases.restorePurchases());
  set(ok);
  return ok;
}

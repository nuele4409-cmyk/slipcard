import { kv } from '@/lib/kv';

/** Small synchronous flags, stored locally. */
const ONBOARDED = 'onboarding.done';

export function isOnboarded() {
  return kv.get(ONBOARDED) === '1';
}

export function setOnboarded() {
  kv.set(ONBOARDED, '1');
}

/** Developer reset: the next launch starts at the welcome screen again. */
export function clearOnboarded() {
  kv.remove(ONBOARDED);
}

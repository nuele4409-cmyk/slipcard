import Storage from 'expo-sqlite/kv-store';
import { Platform } from 'react-native';

/**
 * Tiny synchronous key-value store for flags and preferences.
 * Devices use expo-sqlite's kv-store; on web, SDK 57's SQLite worker cannot
 * hold a second synchronous database next to the app's own, so web uses
 * localStorage.
 */
export const kv = {
  get(key: string): string | null {
    return Platform.OS === 'web' ? globalThis.localStorage?.getItem(key) ?? null : Storage.getItemSync(key);
  },
  set(key: string, value: string) {
    if (Platform.OS === 'web') globalThis.localStorage?.setItem(key, value);
    else Storage.setItemSync(key, value);
  },
  remove(key: string) {
    if (Platform.OS === 'web') globalThis.localStorage?.removeItem(key);
    else Storage.removeItemSync(key);
  },
};

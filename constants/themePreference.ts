import AsyncStorage from '@react-native-async-storage/async-storage';
import { Appearance, Platform } from 'react-native';

export type ThemePreference = 'system' | 'light' | 'dark';

const STORAGE_KEY = '@veda/theme_preference';

let currentPreference: ThemePreference = 'system';
let hasHydrated = false;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function applyNativeAppearance(pref: ThemePreference) {
  if (Platform.OS === 'web') return;
  Appearance.setColorScheme(pref === 'system' ? 'auto' : pref);
}

export function getThemePreference(): ThemePreference {
  return currentPreference;
}

export function subscribeThemePreference(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export async function setThemePreference(
  next: ThemePreference
): Promise<void> {
  currentPreference = next;
  applyNativeAppearance(next);
  notifyListeners();

  try {
    await AsyncStorage.setItem(STORAGE_KEY, next);
  } catch {
    // Ignore storage write errors so theme switching stays responsive
  }
}

export async function hydrateThemePreference(): Promise<void> {
  if (hasHydrated) return;
  hasHydrated = true;

  try {
    const saved = await AsyncStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark' || saved === 'system') {
      currentPreference = saved;
      applyNativeAppearance(saved);
      notifyListeners();
      return;
    }
  } catch {
    // Fall back to system preference
  }

  applyNativeAppearance('system');
}

import { useSyncExternalStore } from 'react';
import { Appearance } from 'react-native';

import {
  getThemePreference,
  subscribeThemePreference,
} from '@/constants/themePreference';

function subscribe(callback: () => void) {
  const appearanceSub = Appearance.addChangeListener(callback);
  const prefUnsub = subscribeThemePreference(callback);
  return () => {
    appearanceSub.remove();
    prefUnsub();
  };
}

function getSnapshot(): 'light' | 'dark' {
  const pref = getThemePreference();
  if (pref === 'light' || pref === 'dark') {
    return pref;
  }
  return Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';
}

export function useColorScheme(): 'light' | 'dark' {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

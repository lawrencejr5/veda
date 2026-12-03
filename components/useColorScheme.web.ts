import { useSyncExternalStore } from 'react';

import {
  getThemePreference,
  subscribeThemePreference,
} from '@/constants/themePreference';

const MEDIA_QUERY = '(prefers-color-scheme: dark)';

function subscribe(callback: () => void) {
  const prefUnsub = subscribeThemePreference(callback);
  if (typeof window === 'undefined' || !window.matchMedia) {
    return prefUnsub;
  }
  const mediaQuery = window.matchMedia(MEDIA_QUERY);
  mediaQuery.addEventListener('change', callback);
  return () => {
    prefUnsub();
    mediaQuery.removeEventListener('change', callback);
  };
}

function getSnapshot(): 'light' | 'dark' {
  const pref = getThemePreference();
  if (pref === 'light' || pref === 'dark') {
    return pref;
  }
  if (typeof window === 'undefined' || !window.matchMedia) {
    return 'light';
  }
  return window.matchMedia(MEDIA_QUERY).matches ? 'dark' : 'light';
}

function getServerSnapshot(): 'light' | 'dark' {
  return 'light';
}

export function useColorScheme(): 'light' | 'dark' {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

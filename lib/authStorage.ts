import type { TokenStorage } from "@convex-dev/auth/react";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

function sanitizeSecureStoreKey(key: string): string {
  // expo-secure-store keys may only contain alphanumeric chars, '.', '-', '_'
  return key.replace(/[^a-zA-Z0-9._-]/g, "_");
}

export const authStorage: TokenStorage =
  Platform.OS === "web"
    ? {
        getItem: (key) => {
          if (typeof localStorage === "undefined") return null;
          return localStorage.getItem(key);
        },
        setItem: (key, value) => {
          if (typeof localStorage === "undefined") return;
          localStorage.setItem(key, value);
        },
        removeItem: (key) => {
          if (typeof localStorage === "undefined") return;
          localStorage.removeItem(key);
        },
      }
    : {
        getItem: (key) => SecureStore.getItemAsync(sanitizeSecureStoreKey(key)),
        setItem: (key, value) =>
          SecureStore.setItemAsync(sanitizeSecureStoreKey(key), value),
        removeItem: (key) =>
          SecureStore.deleteItemAsync(sanitizeSecureStoreKey(key)),
      };

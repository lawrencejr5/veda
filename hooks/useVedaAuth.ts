import { useSignInWithGoogle } from "@convex-dev/auth/methods/google/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { useAction } from "convex/react";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useState } from "react";
import { Platform } from "react-native";

import { api } from "@/convex/_generated/api";

WebBrowser.maybeCompleteAuthSession();

export type ActiveAuthProvider = "google" | "apple" | null;

const SHA256_K = [
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1,
  0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
  0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786,
  0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147,
  0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
  0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b,
  0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a,
  0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
  0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
];

function generateRandomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  if (globalThis.crypto?.getRandomValues) {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function sha256Hex(ascii: string): string {
  const rotr = (value: number, bits: number) =>
    (value >>> bits) | (value << (32 - bits));

  const words: number[] = [];
  const bitLength = ascii.length * 8;
  for (let i = 0; i < ascii.length; i++) {
    words[i >> 2] =
      (words[i >> 2] ?? 0) |
      ((ascii.charCodeAt(i) & 0xff) << (24 - (i % 4) * 8));
  }
  words[ascii.length >> 2] =
    (words[ascii.length >> 2] ?? 0) | (0x80 << (24 - (ascii.length % 4) * 8));
  const paddedLength = (((ascii.length + 8) >> 6) + 1) * 16;
  while (words.length < paddedLength) words.push(0);
  words[paddedLength - 2] = Math.floor(bitLength / 0x100000000);
  words[paddedLength - 1] = bitLength >>> 0;

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Array<number>(64);
  for (let offset = 0; offset < words.length; offset += 16) {
    for (let i = 0; i < 16; i++) w[i] = words[offset + i] ?? 0;
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
    }

    let [a, b, c, d, e, f, g, h] = [h0, h1, h2, h3, h4, h5, h6, h7];
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) | 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) | 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) | 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) | 0;
    }

    h0 = (h0 + a) | 0;
    h1 = (h1 + b) | 0;
    h2 = (h2 + c) | 0;
    h3 = (h3 + d) | 0;
    h4 = (h4 + e) | 0;
    h5 = (h5 + f) | 0;
    h6 = (h6 + g) | 0;
    h7 = (h7 + h) | 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => (n >>> 0).toString(16).padStart(8, "0"))
    .join("");
}

function extractErrorMessage(err: unknown, fallback: string): string {
  if (err && typeof err === "object") {
    if ("data" in err && typeof err.data === "string" && err.data.length > 0) {
      return err.data;
    }
    if (
      "message" in err &&
      typeof err.message === "string" &&
      err.message.length > 0
    ) {
      return err.message;
    }
  }
  return fallback;
}

export function useVedaAuth() {
  const { setSession } = useAuthActions();
  const { signIn: googleSignIn } = useSignInWithGoogle(api.auth);
  const signInWithAppleNative = useAction(api.auth.signInWithAppleNative);

  const [activeProvider, setActiveProvider] =
    useState<ActiveAuthProvider>(null);
  const [error, setError] = useState<string | null>(null);

  const clearError = useCallback(() => setError(null), []);

  const handleGoogleSignIn = useCallback(async () => {
    if (activeProvider !== null) return;
    setError(null);
    setActiveProvider("google");

    try {
      if (Platform.OS === "web") {
        const result = await googleSignIn();
        if (result.status === "error") {
          setError("Could not start Google sign-in. Please try again.");
        }
        return;
      }

      const siteUrl = process.env.EXPO_PUBLIC_CONVEX_SITE_URL?.replace(
        /\/$/,
        "",
      );
      if (!siteUrl) {
        setError("Google sign-in is not configured yet.");
        return;
      }

      const appReturnUrl = Linking.createURL("auth-callback");
      const bridgeUrl = `${siteUrl}/auth/mobile-callback?appRedirect=${encodeURIComponent(
        appReturnUrl,
      )}`;

      const started = await googleSignIn({ redirectTo: bridgeUrl });
      if (started.status !== "redirect") {
        setError("Could not connect to Google. Please try again.");
        return;
      }

      const browserResult = await WebBrowser.openAuthSessionAsync(
        started.redirect.toString(),
        appReturnUrl,
      );

      if (browserResult.type === "cancel" || browserResult.type === "dismiss") {
        return;
      }

      if (browserResult.type !== "success" || !browserResult.url) {
        setError("Google sign-in was interrupted. Please try again.");
        return;
      }

      let code: string | undefined;
      let oauthError: string | undefined;

      // Parse query string directly so custom schemes (exp://, veda://) work
      // reliably across Hermes / React Native URL implementations.
      const rawUrl = browserResult.url;
      const hashIndex = rawUrl.indexOf("#");
      const withoutHash = hashIndex >= 0 ? rawUrl.slice(0, hashIndex) : rawUrl;
      const queryIndex = withoutHash.indexOf("?");
      if (queryIndex >= 0) {
        const searchParams = new URLSearchParams(
          withoutHash.slice(queryIndex + 1),
        );
        code =
          searchParams.get("convexAuthCode") ??
          searchParams.get("code") ??
          undefined;
        oauthError =
          searchParams.get("convexAuthError") ??
          searchParams.get("error") ??
          undefined;
      }

      if (!code && !oauthError) {
        const parsed = Linking.parse(rawUrl);
        const rawCode =
          parsed.queryParams?.convexAuthCode ?? parsed.queryParams?.code;
        const rawError =
          parsed.queryParams?.convexAuthError ?? parsed.queryParams?.error;
        code = typeof rawCode === "string" ? rawCode : undefined;
        oauthError = typeof rawError === "string" ? rawError : undefined;
      }

      if (oauthError === "access_denied") {
        return;
      }

      if (oauthError) {
        setError(`Google sign-in failed (${oauthError}). Please try again.`);
        return;
      }

      if (!code) {
        setError(
          `Google sign-in returned without an authorization code (${rawUrl.split("?")[0]}).`,
        );
        return;
      }

      const completed = await googleSignIn({ code });
      if (completed.status === "error") {
        setError("Your sign-in session expired. Please try again.");
      }
    } catch (err) {
      setError(
        extractErrorMessage(
          err,
          "Something went wrong with Google sign-in. Please try again.",
        ),
      );
    } finally {
      setActiveProvider(null);
    }
  }, [activeProvider, googleSignIn]);

  const handleAppleSignIn = useCallback(async () => {
    if (activeProvider !== null) return;
    setError(null);

    if (Platform.OS !== "ios") {
      setError(
        "Sign in with Apple is only supported on iOS devices. Please continue with Google.",
      );
      return;
    }

    setActiveProvider("apple");

    try {
      const isAvailable = await AppleAuthentication.isAvailableAsync();
      if (!isAvailable) {
        setError(
          "Sign in with Apple is not available on this device. Please continue with Google.",
        );
        return;
      }

      const rawNonce = generateRandomHex(32);
      const hashedNonce = sha256Hex(rawNonce);

      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
        nonce: hashedNonce,
      });

      if (!credential.identityToken) {
        setError("Apple did not return an identity token. Please try again.");
        return;
      }

      const nameParts = [
        credential.fullName?.givenName,
        credential.fullName?.familyName,
      ].filter((part): part is string =>
        Boolean(part && part.trim().length > 0),
      );
      const fullName = nameParts.length > 0 ? nameParts.join(" ") : undefined;

      const result = await signInWithAppleNative({
        identityToken: credential.identityToken,
        rawNonce,
        fullName,
      });

      await setSession(result.tokens);
    } catch (err) {
      if (
        err &&
        typeof err === "object" &&
        "code" in err &&
        err.code === "ERR_REQUEST_CANCELED"
      ) {
        return;
      }
      setError(
        extractErrorMessage(
          err,
          "Could not complete Apple sign-in. Please try again.",
        ),
      );
    } finally {
      setActiveProvider(null);
    }
  }, [activeProvider, setSession, signInWithAppleNative]);

  return {
    activeProvider,
    error,
    clearError,
    signInWithGoogle: handleGoogleSignIn,
    signInWithApple: handleAppleSignIn,
  };
}

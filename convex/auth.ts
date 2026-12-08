import { setupGoogle } from "@convex-dev/auth/methods/google/server";
import { setupConvexAuth } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";

import { components, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { action, env, internalMutation } from "./_generated/server";

const ACCESS_TOKEN_TTL_SECONDS = 60;
const SESSION_MAX_LIFETIME_SECONDS = 30 * 24 * 60 * 60; // 30 days
const APPLE_ISSUER = "https://appleid.apple.com";
const APPLE_JWKS_URL = "https://appleid.apple.com/auth/keys";
const APPLE_BUNDLE_ID = "com.lawrencejr.veda";
const EXPO_GO_BUNDLE_ID = "host.exp.Exponent";

function getAllowedRedirectOrigins(): string[] {
  const candidates = [
    env.CONVEX_SITE_URL,
    env.APP_WEB_ORIGIN,
    "http://localhost:8081",
    "http://localhost:19006",
  ];

  const origins = new Set<string>();
  for (const raw of candidates) {
    if (!raw) continue;
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignore malformed env values
    }
  }
  return Array.from(origins);
}

const auth = setupConvexAuth({
  component: components.auth,
  accessTokenTtlSeconds: ACCESS_TOKEN_TTL_SECONDS,
  refreshInactivityTimeoutSeconds: SESSION_MAX_LIFETIME_SECONDS,
  sessionMaxLifetimeSeconds: SESSION_MAX_LIFETIME_SECONDS,
});

export const { signOut, refreshSession, isAuthenticated } = auth;

export const { startSignInWithGoogle, completeSignInWithGoogle } = setupGoogle(
  auth,
  {
    component: components.authGoogle,
    allowedRedirectOrigins: getAllowedRedirectOrigins(),
  }
).attachUserCallbacks({
  createUser: internal.users.createUserGoogle,
  onSignIn: internal.users.onSignInGoogle,
});

// ---------------------------------------------------------------------------
// Native Apple Sign-In (expo-apple-authentication)
// Verifies Apple's OIDC identityToken against Apple's public JWKS using Web
// Crypto, then links/creates the user and mints a @convex-dev/auth session.
// ---------------------------------------------------------------------------

type AppleJwk = JsonWebKey & {
  kid?: string;
  alg?: string;
  use?: string;
};

type AppleJwtHeader = {
  alg?: string;
  kid?: string;
};

type AppleJwtPayload = {
  iss?: string;
  aud?: string | string[];
  exp?: number;
  sub?: string;
  email?: string;
  email_verified?: boolean | string;
  nonce?: string;
};

let cachedAppleKeys: { keys: AppleJwk[]; fetchedAt: number } | null = null;
const JWKS_CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

function base64UrlToUint8Array(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  const padLength = (4 - (padded.length % 4)) % 4;
  const base64 = padded + "=".repeat(padLength);
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeBase64UrlJson<T>(segment: string): T {
  const bytes = base64UrlToUint8Array(segment);
  const text = new TextDecoder().decode(bytes);
  return JSON.parse(text) as T;
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function fetchAppleJwk(kid: string): Promise<AppleJwk> {
  const now = Date.now();
  if (cachedAppleKeys && now - cachedAppleKeys.fetchedAt < JWKS_CACHE_TTL_MS) {
    const cached = cachedAppleKeys.keys.find((k) => k.kid === kid);
    if (cached) return cached;
  }

  const response = await fetch(APPLE_JWKS_URL);
  if (!response.ok) {
    throw new ConvexError("Could not reach Apple to verify your sign-in.");
  }

  const body = (await response.json()) as { keys?: AppleJwk[] };
  if (!Array.isArray(body.keys)) {
    throw new ConvexError("Invalid Apple signing key response.");
  }

  cachedAppleKeys = { keys: body.keys, fetchedAt: now };
  const match = body.keys.find((k) => k.kid === kid);
  if (!match) {
    throw new ConvexError("Apple sign-in token key is no longer valid.");
  }
  return match;
}

async function verifyAppleIdentityToken(
  identityToken: string,
  rawNonce: string | undefined
): Promise<{
  sub: string;
  email: string | undefined;
  emailVerified: boolean;
}> {
  const segments = identityToken.split(".");
  if (segments.length !== 3) {
    throw new ConvexError("Invalid Apple identity token format.");
  }

  const [headerSegment, payloadSegment, signatureSegment] = segments;
  const header = decodeBase64UrlJson<AppleJwtHeader>(headerSegment);
  if (header.alg !== "RS256" || !header.kid) {
    throw new ConvexError("Unsupported Apple identity token algorithm.");
  }

  const jwk = await fetchAppleJwk(header.kid);
  const publicKey = await crypto.subtle.importKey(
    "jwk",
    jwk,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["verify"]
  );

  const signingInput = new TextEncoder().encode(
    `${headerSegment}.${payloadSegment}`
  );
  const signature = base64UrlToUint8Array(signatureSegment);

  const isSignatureValid = await crypto.subtle.verify(
    "RSASSA-PKCS1-v1_5",
    publicKey,
    signature,
    signingInput
  );

  if (!isSignatureValid) {
    throw new ConvexError("Apple identity token signature verification failed.");
  }

  const payload = decodeBase64UrlJson<AppleJwtPayload>(payloadSegment);

  if (payload.iss !== APPLE_ISSUER) {
    throw new ConvexError("Invalid Apple identity token issuer.");
  }

  const allowedAudiences = [APPLE_BUNDLE_ID];
  if (env.ALLOW_EXPO_GO_APPLE_AUTH === "true") {
    allowedAudiences.push(EXPO_GO_BUNDLE_ID);
  }
  const audiences = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (
    audiences.length !== 1 ||
    !audiences[0] ||
    !allowedAudiences.includes(audiences[0])
  ) {
    throw new ConvexError("Apple identity token audience mismatch.");
  }

  if (typeof payload.exp !== "number" || payload.exp * 1000 <= Date.now()) {
    throw new ConvexError("Apple identity token has expired.");
  }

  if (typeof payload.sub !== "string" || payload.sub.length === 0) {
    throw new ConvexError("Apple identity token is missing subject.");
  }

  if (rawNonce) {
    const expectedNonce = await sha256Hex(rawNonce);
    if (payload.nonce !== expectedNonce) {
      throw new ConvexError("Apple sign-in nonce verification failed.");
    }
  }

  return {
    sub: payload.sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    emailVerified:
      payload.email_verified === true || payload.email_verified === "true",
  };
}

const tokenBundleValidator = v.object({
  accessToken: v.string(),
  refreshToken: v.string(),
  refreshTokenExpiresAt: v.number(),
  userId: v.string(),
});

type TokenBundleResult = {
  accessToken: string;
  refreshToken: string;
  refreshTokenExpiresAt: number;
  userId: string;
};

export const completeAppleNativeSignIn = internalMutation({
  args: {
    appleSubject: v.string(),
    email: v.optional(v.string()),
    emailVerified: v.boolean(),
    fullName: v.optional(v.string()),
  },
  returns: tokenBundleValidator,
  handler: async (ctx, args): Promise<TokenBundleResult> => {
    const userId: Id<"users"> = await ctx.runMutation(
      internal.users.resolveOrCreateAppleUser,
      args
    );

    return await ctx.runMutation(
      components.auth.public._internal_dangerous_signIn,
      {
        userId,
        componentPath: "appleNative",
        claims: {
          method: "apple",
          profile: {
            id: args.appleSubject,
            email: args.email,
            emailVerified: args.emailVerified,
            name: args.fullName,
          },
        },
        accessTokenTtlSeconds: ACCESS_TOKEN_TTL_SECONDS,
        refreshInactivityTimeoutSeconds: SESSION_MAX_LIFETIME_SECONDS,
        sessionMaxLifetimeSeconds: SESSION_MAX_LIFETIME_SECONDS,
      }
    );
  },
});

export const signInWithAppleNative = action({
  args: {
    identityToken: v.string(),
    rawNonce: v.optional(v.string()),
    fullName: v.optional(v.string()),
  },
  returns: v.object({
    status: v.literal("complete"),
    tokens: tokenBundleValidator,
  }),
  handler: async (
    ctx,
    args
  ): Promise<{ status: "complete"; tokens: TokenBundleResult }> => {
    const verified = await verifyAppleIdentityToken(
      args.identityToken,
      args.rawNonce
    );

    const tokens: TokenBundleResult = await ctx.runMutation(
      internal.auth.completeAppleNativeSignIn,
      {
        appleSubject: verified.sub,
        email: verified.email,
        emailVerified: verified.emailVerified,
        fullName: args.fullName,
      }
    );

    return {
      status: "complete",
      tokens,
    };
  },
});

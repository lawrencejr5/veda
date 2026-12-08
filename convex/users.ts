import { vGoogleProfile } from "@convex-dev/auth/methods/google/server";
import { getAuthUserId } from "@convex-dev/auth/server";
import { v } from "convex/values";

import { internalMutation, query } from "./_generated/server";

type AuthProvider = "google" | "apple";

const DEFAULT_PREFERENCES = {
  theme: "system" as const,
  voiceResponses: true,
  hapticsEnabled: true,
  pushNotifications: true,
  dailyBriefingTime: "07:30",
  memoryEnabled: true,
  calendarSyncProvider: "none" as const,
};

function normalizeEmail(email: string | undefined): string | undefined {
  const cleaned = email?.trim().toLowerCase();
  return cleaned && cleaned.length > 0 ? cleaned : undefined;
}

function mergeProviders(
  existing: AuthProvider[] | undefined,
  next: AuthProvider
): AuthProvider[] {
  const set = new Set<AuthProvider>(existing ?? []);
  set.add(next);
  return Array.from(set);
}

function deriveName(
  name: string | undefined,
  email: string | undefined
): string {
  const trimmed = name?.trim();
  if (trimmed && trimmed.length > 0) return trimmed;
  if (email) {
    const localPart = email.split("@")[0]?.trim();
    if (localPart && localPart.length > 0) return localPart;
  }
  return "Veda User";
}

function deriveDisplayName(fullName: string): string {
  const firstToken = fullName.trim().split(/\s+/)[0];
  return firstToken && firstToken.length > 0 ? firstToken : fullName;
}

/**
 * Returns the currently signed-in user document, or `null` when signed out.
 */
export const currentUser = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }
    return await ctx.db.get("users", userId);
  },
});

/**
 * Called by @convex-dev/auth Google OAuth on first sign-in for a Google `sub`.
 * Links to an existing account when the verified email already exists
 * (e.g. a user who previously signed up with Apple) instead of duplicating.
 */
export const createUserGoogle = internalMutation({
  args: {
    method: v.object({
      name: v.literal("google"),
      profile: vGoogleProfile,
    }),
  },
  returns: v.id("users"),
  handler: async (ctx, { method: { profile } }) => {
    const now = Date.now();
    const email = normalizeEmail(profile.email);

    if (profile.emailVerified && email) {
      const existing = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email))
        .unique();

      if (existing !== null) {
        const resolvedName =
          existing.name && existing.name !== "Veda User"
            ? existing.name
            : deriveName(profile.name, email);

        await ctx.db.patch("users", existing._id, {
          name: resolvedName,
          displayName: existing.displayName ?? deriveDisplayName(resolvedName),
          avatarUrl: existing.avatarUrl ?? profile.picture,
          emailVerifiedAt: existing.emailVerifiedAt ?? now,
          authProviders: mergeProviders(existing.authProviders, "google"),
          lastActiveAt: now,
          updatedAt: now,
        });
        return existing._id;
      }
    }

    const resolvedName = deriveName(profile.name, email);
    return await ctx.db.insert("users", {
      name: resolvedName,
      displayName: deriveDisplayName(resolvedName),
      email,
      emailVerifiedAt: profile.emailVerified ? now : undefined,
      avatarUrl: profile.picture,
      authProviders: ["google"],
      plan: "free",
      preferences: DEFAULT_PREFERENCES,
      onboardingCompleted: false,
      lastActiveAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Runs on every Google sign-in to keep provider metadata and activity fresh.
 */
export const onSignInGoogle = internalMutation({
  args: {
    method: v.object({
      name: v.literal("google"),
      profile: vGoogleProfile,
    }),
    userId: v.id("users"),
  },
  returns: v.null(),
  handler: async (ctx, { method: { profile }, userId }) => {
    const user = await ctx.db.get("users", userId);
    if (user === null) return null;

    const now = Date.now();
    const email = normalizeEmail(profile.email);

    await ctx.db.patch("users", userId, {
      email: user.email ?? email,
      emailVerifiedAt:
        user.emailVerifiedAt ?? (profile.emailVerified ? now : undefined),
      avatarUrl: user.avatarUrl ?? profile.picture,
      authProviders: mergeProviders(user.authProviders, "google"),
      lastActiveAt: now,
      updatedAt: now,
    });

    return null;
  },
});

/**
 * Resolves or creates a user from verified native Apple Sign-In claims.
 * Order of lookup:
 * 1. Match existing user by stable Apple `sub` (`appleSubject`).
 * 2. If email is verified, match existing user by `email` (e.g. prior Google
 *    sign-up) and link Apple to that exact same account.
 * 3. Otherwise create a new user account.
 */
export const resolveOrCreateAppleUser = internalMutation({
  args: {
    appleSubject: v.string(),
    email: v.optional(v.string()),
    emailVerified: v.boolean(),
    fullName: v.optional(v.string()),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    const now = Date.now();
    const email = normalizeEmail(args.email);

    // 1. Returning Apple user (Apple omits name/email after first sign-in)
    const existingBySubject = await ctx.db
      .query("users")
      .withIndex("by_appleSubject", (q) =>
        q.eq("appleSubject", args.appleSubject)
      )
      .unique();

    if (existingBySubject !== null) {
      const resolvedName =
        existingBySubject.name && existingBySubject.name !== "Veda User"
          ? existingBySubject.name
          : deriveName(args.fullName, email ?? existingBySubject.email);

      await ctx.db.patch("users", existingBySubject._id, {
        name: resolvedName,
        displayName:
          existingBySubject.displayName ?? deriveDisplayName(resolvedName),
        email: existingBySubject.email ?? email,
        emailVerifiedAt:
          existingBySubject.emailVerifiedAt ??
          (args.emailVerified ? now : undefined),
        authProviders: mergeProviders(existingBySubject.authProviders, "apple"),
        lastActiveAt: now,
        updatedAt: now,
      });
      return existingBySubject._id;
    }

    // 2. Link Apple to an existing account with the same verified email
    if (args.emailVerified && email) {
      const existingByEmail = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email))
        .unique();

      if (existingByEmail !== null) {
        const resolvedName =
          existingByEmail.name && existingByEmail.name !== "Veda User"
            ? existingByEmail.name
            : deriveName(args.fullName, email);

        await ctx.db.patch("users", existingByEmail._id, {
          name: resolvedName,
          displayName:
            existingByEmail.displayName ?? deriveDisplayName(resolvedName),
          appleSubject: args.appleSubject,
          emailVerifiedAt: existingByEmail.emailVerifiedAt ?? now,
          authProviders: mergeProviders(existingByEmail.authProviders, "apple"),
          lastActiveAt: now,
          updatedAt: now,
        });
        return existingByEmail._id;
      }
    }

    // 3. Brand new Apple user
    const resolvedName = deriveName(args.fullName, email);
    return await ctx.db.insert("users", {
      name: resolvedName,
      displayName: deriveDisplayName(resolvedName),
      email,
      emailVerifiedAt: args.emailVerified ? now : undefined,
      appleSubject: args.appleSubject,
      authProviders: ["apple"],
      plan: "free",
      preferences: DEFAULT_PREFERENCES,
      onboardingCompleted: false,
      lastActiveAt: now,
      updatedAt: now,
    });
  },
});

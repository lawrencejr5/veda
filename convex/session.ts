import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";

import type { Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import { sessionSourceValidator } from "./validators";

const MAX_SESSIONS_LIST = 50;
const MAX_TITLE_LENGTH = 80;

function sanitizeTitle(raw: string): string {
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (normalized.length === 0) return "New chat";
  if (normalized.length <= MAX_TITLE_LENGTH) return normalized;
  return `${normalized.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`;
}

/**
 * List the signed-in user's active (non-archived) chat sessions,
 * ordered newest activity first. Powers "Recent chats" in the drawer.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return [];
    }

    return await ctx.db
      .query("sessions")
      .withIndex("by_userId_isArchived_lastMessageAt", (q) =>
        q.eq("userId", userId).eq("isArchived", false)
      )
      .order("desc")
      .take(MAX_SESSIONS_LIST);
  },
});

/**
 * Fetch a single chat session owned by the signed-in user.
 */
export const get = query({
  args: {
    sessionId: v.id("sessions"),
  },
  handler: async (ctx, args) => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }

    const session = await ctx.db.get("sessions", args.sessionId);
    if (session === null || session.userId !== userId) {
      return null;
    }

    return session;
  },
});

/**
 * Create a new chat session for the signed-in user.
 */
export const create = mutation({
  args: {
    title: v.optional(v.string()),
    sourceType: v.optional(sessionSourceValidator),
    sourceInsightId: v.optional(v.id("insights")),
    sourceScheduleId: v.optional(v.id("schedules")),
  },
  returns: v.id("sessions"),
  handler: async (ctx, args): Promise<Id<"sessions">> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to start a chat.");
    }

    const now = Date.now();
    return await ctx.db.insert("sessions", {
      userId,
      title: sanitizeTitle(args.title ?? "New chat"),
      sourceType: args.sourceType ?? "chat",
      sourceInsightId: args.sourceInsightId,
      sourceScheduleId: args.sourceScheduleId,
      isPinned: false,
      isArchived: false,
      messageCount: 0,
      lastMessageAt: now,
      updatedAt: now,
    });
  },
});

/**
 * Rename an existing chat session title.
 */
export const rename = mutation({
  args: {
    sessionId: v.id("sessions"),
    title: v.string(),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to rename a chat.");
    }

    const session = await ctx.db.get("sessions", args.sessionId);
    if (session === null || session.userId !== userId) {
      throw new ConvexError("Chat session not found.");
    }

    const cleaned = sanitizeTitle(args.title);
    await ctx.db.patch("sessions", args.sessionId, {
      title: cleaned,
      updatedAt: Date.now(),
    });

    return null;
  },
});

/**
 * Permanently delete a chat session and all of its messages.
 */
export const remove = mutation({
  args: {
    sessionId: v.id("sessions"),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to delete a chat.");
    }

    const session = await ctx.db.get("sessions", args.sessionId);
    if (session === null || session.userId !== userId) {
      throw new ConvexError("Chat session not found.");
    }

    const messages = await ctx.db
      .query("chats")
      .withIndex("by_sessionId", (q) => q.eq("sessionId", args.sessionId))
      .collect();

    for (const msg of messages) {
      await ctx.db.delete("chats", msg._id);
    }

    await ctx.db.delete("sessions", args.sessionId);
    return null;
  },
});

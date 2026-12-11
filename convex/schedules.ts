import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
} from "./_generated/server";
import { scheduleCategoryValidator } from "./validators";

function sanitizeTitle(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, 120);
}

function isValidDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function clampStartMinutes(value: number): number {
  if (!Number.isFinite(value)) return 540; // 9:00 AM default
  return Math.max(0, Math.min(1439, Math.round(value)));
}

function clampDurationMinutes(value: number): number {
  if (!Number.isFinite(value)) return 30;
  return Math.max(5, Math.min(720, Math.round(value)));
}

export function formatMinutesTo12h(startMinutes: number): string {
  const clamped = clampStartMinutes(startMinutes);
  const h24 = Math.floor(clamped / 60);
  const mins = String(clamped % 60).padStart(2, "0");
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${h12}:${mins} ${period}`;
}

function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + days));
  const ny = dt.getUTCFullYear();
  const nm = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const nd = String(dt.getUTCDate()).padStart(2, "0");
  return `${ny}-${nm}-${nd}`;
}

/**
 * List all schedules for the signed-in user ordered by dateKey & startMinutes.
 * Powers ExpandableCalendar dots and ScheduleTimeline on SchedulesScreen.
 */
export const list = query({
  args: {},
  handler: async (ctx): Promise<Doc<"schedules">[]> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return [];
    }

    return await ctx.db
      .query("schedules")
      .withIndex("by_userId_dateKey_startMinutes", (q) =>
        q.eq("userId", userId)
      )
      .order("asc")
      .collect();
  },
});

/**
 * List schedules for a specific dateKey ("YYYY-MM-DD"), sorted chronologically.
 * Powers TodayScheduleSection on the Home screen.
 */
export const listByDate = query({
  args: {
    dateKey: v.string(),
  },
  handler: async (ctx, args): Promise<Doc<"schedules">[]> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null || !isValidDateKey(args.dateKey)) {
      return [];
    }

    return await ctx.db
      .query("schedules")
      .withIndex("by_userId_dateKey_startMinutes", (q) =>
        q.eq("userId", userId).eq("dateKey", args.dateKey)
      )
      .order("asc")
      .collect();
  },
});

/**
 * Create a manual schedule item.
 */
export const create = mutation({
  args: {
    title: v.string(),
    dateKey: v.string(),
    startMinutes: v.number(),
    durationMinutes: v.number(),
    location: v.optional(v.string()),
    notes: v.optional(v.string()),
    category: scheduleCategoryValidator,
    isPriority: v.optional(v.boolean()),
    linkedGoalId: v.optional(v.id("goals")),
  },
  returns: v.id("schedules"),
  handler: async (ctx, args): Promise<Id<"schedules">> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to add a schedule.");
    }

    const title = sanitizeTitle(args.title);
    if (title.length === 0) {
      throw new ConvexError("Schedule title cannot be empty.");
    }
    if (!isValidDateKey(args.dateKey)) {
      throw new ConvexError("Invalid schedule date.");
    }

    const now = Date.now();
    return await ctx.db.insert("schedules", {
      userId,
      title,
      dateKey: args.dateKey,
      startMinutes: clampStartMinutes(args.startMinutes),
      durationMinutes: clampDurationMinutes(args.durationMinutes),
      location: args.location?.trim() || undefined,
      notes: args.notes?.trim() || undefined,
      category: args.category,
      completed: false,
      isPriority: args.isPriority ?? false,
      source: "manual",
      linkedGoalId: args.linkedGoalId,
      updatedAt: now,
    });
  },
});

/**
 * Update an existing schedule item.
 */
export const update = mutation({
  args: {
    scheduleId: v.id("schedules"),
    title: v.optional(v.string()),
    dateKey: v.optional(v.string()),
    startMinutes: v.optional(v.number()),
    durationMinutes: v.optional(v.number()),
    location: v.optional(v.string()),
    notes: v.optional(v.string()),
    category: v.optional(scheduleCategoryValidator),
    isPriority: v.optional(v.boolean()),
    completed: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to update a schedule.");
    }

    const existing = await ctx.db.get("schedules", args.scheduleId);
    if (existing === null || existing.userId !== userId) {
      throw new ConvexError("Schedule item not found.");
    }

    const nextTitle =
      args.title !== undefined ? sanitizeTitle(args.title) : existing.title;
    if (nextTitle.length === 0) {
      throw new ConvexError("Schedule title cannot be empty.");
    }

    const now = Date.now();
    const nextCompleted = args.completed ?? existing.completed;

    await ctx.db.patch("schedules", args.scheduleId, {
      title: nextTitle,
      dateKey:
        args.dateKey !== undefined && isValidDateKey(args.dateKey)
          ? args.dateKey
          : existing.dateKey,
      startMinutes:
        args.startMinutes !== undefined
          ? clampStartMinutes(args.startMinutes)
          : existing.startMinutes,
      durationMinutes:
        args.durationMinutes !== undefined
          ? clampDurationMinutes(args.durationMinutes)
          : existing.durationMinutes,
      location:
        args.location !== undefined
          ? args.location.trim() || undefined
          : existing.location,
      notes:
        args.notes !== undefined
          ? args.notes.trim() || undefined
          : existing.notes,
      category: args.category ?? existing.category,
      isPriority: args.isPriority ?? existing.isPriority,
      completed: nextCompleted,
      completedAt: nextCompleted ? existing.completedAt ?? now : undefined,
      updatedAt: now,
    });

    return null;
  },
});

/**
 * Toggle a schedule item's completed status.
 */
export const toggleComplete = mutation({
  args: {
    scheduleId: v.id("schedules"),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to update a schedule.");
    }

    const existing = await ctx.db.get("schedules", args.scheduleId);
    if (existing === null || existing.userId !== userId) {
      throw new ConvexError("Schedule item not found.");
    }

    const now = Date.now();
    const nextCompleted = !existing.completed;

    await ctx.db.patch("schedules", args.scheduleId, {
      completed: nextCompleted,
      completedAt: nextCompleted ? now : undefined,
      updatedAt: now,
    });

    return null;
  },
});

/**
 * Permanently delete a schedule item.
 */
export const remove = mutation({
  args: {
    scheduleId: v.id("schedules"),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to delete a schedule.");
    }

    const existing = await ctx.db.get("schedules", args.scheduleId);
    if (existing === null || existing.userId !== userId) {
      throw new ConvexError("Schedule item not found.");
    }

    await ctx.db.delete("schedules", args.scheduleId);
    return null;
  },
});

export type AIScheduleSnapshot = {
  id: Id<"schedules">;
  dateKey: string;
  startTime: string;
  startMinutes: number;
  durationMinutes: number;
  title: string;
  category: Doc<"schedules">["category"];
  location?: string;
  completed: boolean;
  isPriority: boolean;
};

/**
 * Compact schedule window for Xelma's AI schedule planner (past 3 days through +30 days).
 */
export const listForAI = internalQuery({
  args: {
    userId: v.id("users"),
    todayDateKey: v.string(),
    daysBefore: v.optional(v.number()),
    daysAfter: v.optional(v.number()),
  },
  handler: async (ctx, args): Promise<AIScheduleSnapshot[]> => {
    const startKey = addDaysToDateKey(
      args.todayDateKey,
      -(args.daysBefore ?? 3)
    );
    const endKey = addDaysToDateKey(args.todayDateKey, args.daysAfter ?? 30);

    const items = await ctx.db
      .query("schedules")
      .withIndex("by_userId_dateKey_startMinutes", (q) =>
        q
          .eq("userId", args.userId)
          .gte("dateKey", startKey)
          .lte("dateKey", endKey)
      )
      .order("asc")
      .take(60);

    return items.map((item) => ({
      id: item._id,
      dateKey: item.dateKey,
      startTime: formatMinutesTo12h(item.startMinutes),
      startMinutes: item.startMinutes,
      durationMinutes: item.durationMinutes,
      title: item.title,
      category: item.category,
      location: item.location,
      completed: item.completed,
      isPriority: item.isPriority,
    }));
  },
});

const aiScheduleOperationValidator = v.union(
  v.object({
    type: v.literal("create"),
    title: v.string(),
    dateKey: v.string(),
    startMinutes: v.number(),
    durationMinutes: v.number(),
    category: scheduleCategoryValidator,
    location: v.optional(v.string()),
    notes: v.optional(v.string()),
    isPriority: v.optional(v.boolean()),
  }),
  v.object({
    type: v.literal("update"),
    scheduleId: v.id("schedules"),
    title: v.optional(v.string()),
    dateKey: v.optional(v.string()),
    startMinutes: v.optional(v.number()),
    durationMinutes: v.optional(v.number()),
    category: v.optional(scheduleCategoryValidator),
    location: v.optional(v.string()),
    notes: v.optional(v.string()),
    isPriority: v.optional(v.boolean()),
    completed: v.optional(v.boolean()),
  }),
  v.object({
    type: v.literal("delete"),
    scheduleId: v.id("schedules"),
  })
);

/**
 * Atomically execute 1..N AI schedule operations (create / update / delete).
 */
export const applyOperationsInternal = internalMutation({
  args: {
    userId: v.id("users"),
    operations: v.array(aiScheduleOperationValidator),
  },
  returns: v.object({
    appliedCount: v.number(),
    primaryScheduleId: v.optional(v.id("schedules")),
    primaryDateKey: v.optional(v.string()),
  }),
  handler: async (
    ctx,
    args
  ): Promise<{
    appliedCount: number;
    primaryScheduleId?: Id<"schedules">;
    primaryDateKey?: string;
  }> => {
    const now = Date.now();
    let appliedCount = 0;
    let primaryScheduleId: Id<"schedules"> | undefined;
    let primaryDateKey: string | undefined;

    for (const op of args.operations) {
      if (op.type === "create") {
        const title = sanitizeTitle(op.title);
        if (!title || !isValidDateKey(op.dateKey)) continue;

        const id = await ctx.db.insert("schedules", {
          userId: args.userId,
          title,
          dateKey: op.dateKey,
          startMinutes: clampStartMinutes(op.startMinutes),
          durationMinutes: clampDurationMinutes(op.durationMinutes),
          location: op.location?.trim() || undefined,
          notes: op.notes?.trim() || undefined,
          category: op.category,
          completed: false,
          isPriority: op.isPriority ?? false,
          source: "ai",
          updatedAt: now,
        });

        appliedCount++;
        primaryScheduleId ??= id;
        primaryDateKey ??= op.dateKey;
      } else if (op.type === "update") {
        const existing = await ctx.db.get("schedules", op.scheduleId);
        if (existing === null || existing.userId !== args.userId) continue;

        const nextTitle =
          op.title !== undefined && sanitizeTitle(op.title).length > 0
            ? sanitizeTitle(op.title)
            : existing.title;
        const nextDateKey =
          op.dateKey !== undefined && isValidDateKey(op.dateKey)
            ? op.dateKey
            : existing.dateKey;
        const nextCompleted = op.completed ?? existing.completed;

        await ctx.db.patch("schedules", existing._id, {
          title: nextTitle,
          dateKey: nextDateKey,
          startMinutes:
            op.startMinutes !== undefined
              ? clampStartMinutes(op.startMinutes)
              : existing.startMinutes,
          durationMinutes:
            op.durationMinutes !== undefined
              ? clampDurationMinutes(op.durationMinutes)
              : existing.durationMinutes,
          category: op.category ?? existing.category,
          location:
            op.location !== undefined
              ? op.location.trim() || undefined
              : existing.location,
          notes:
            op.notes !== undefined
              ? op.notes.trim() || undefined
              : existing.notes,
          isPriority: op.isPriority ?? existing.isPriority,
          completed: nextCompleted,
          completedAt: nextCompleted ? existing.completedAt ?? now : undefined,
          updatedAt: now,
        });

        appliedCount++;
        primaryScheduleId ??= existing._id;
        primaryDateKey ??= nextDateKey;
      } else if (op.type === "delete") {
        const existing = await ctx.db.get("schedules", op.scheduleId);
        if (existing === null || existing.userId !== args.userId) continue;

        await ctx.db.delete("schedules", existing._id);
        appliedCount++;
        primaryDateKey ??= existing.dateKey;
      }
    }

    return {
      appliedCount,
      primaryScheduleId,
      primaryDateKey,
    };
  },
});

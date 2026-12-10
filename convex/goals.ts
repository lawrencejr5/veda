import { getAuthUserId } from "@convex-dev/auth/server";
import { ConvexError, v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import {
  internalMutation,
  internalQuery,
  mutation,
  query,
  type MutationCtx,
  type QueryCtx,
} from "./_generated/server";
import { goalCategoryValidator } from "./validators";

export type HydratedGoal = Doc<"goals"> & {
  subgoals: Doc<"subgoals">[];
};

const subgoalInputValidator = v.object({
  id: v.optional(v.id("subgoals")),
  title: v.string(),
  done: v.optional(v.boolean()),
});

function sanitizeGoalTitle(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 120);
}

function sanitizeSubgoalTitle(raw: string): string {
  const cleaned = raw.replace(/\s+/g, " ").trim();
  return cleaned.slice(0, 140);
}

function isValidDateKey(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value);
}

function fallbackTargetDateKey(daysAhead = 14): string {
  const date = new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000);
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

async function hydrateGoal(
  ctx: QueryCtx | MutationCtx,
  goal: Doc<"goals">
): Promise<HydratedGoal> {
  const subgoals = await ctx.db
    .query("subgoals")
    .withIndex("by_goalId_order", (q) => q.eq("goalId", goal._id))
    .order("asc")
    .collect();
  return { ...goal, subgoals };
}

/**
 * List all non-archived goals for the signed-in user, hydrated with ordered sub-goals.
 */
export const list = query({
  args: {},
  handler: async (ctx): Promise<HydratedGoal[]> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return [];
    }

    const goals = await ctx.db
      .query("goals")
      .withIndex("by_userId", (q) => q.eq("userId", userId))
      .order("desc")
      .collect();

    const visible = goals.filter((g) => g.status !== "archived");
    return await Promise.all(visible.map((goal) => hydrateGoal(ctx, goal)));
  },
});

/**
 * Fetch a single goal + its ordered sub-goals by ID.
 * Returns null if deleted or not owned by the signed-in user.
 */
export const get = query({
  args: {
    goalId: v.id("goals"),
  },
  handler: async (ctx, args): Promise<HydratedGoal | null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      return null;
    }

    const goal = await ctx.db.get("goals", args.goalId);
    if (goal === null || goal.userId !== userId || goal.status === "archived") {
      return null;
    }

    return await hydrateGoal(ctx, goal);
  },
});

/**
 * Create a new goal with optional initial sub-goals.
 */
export const create = mutation({
  args: {
    title: v.string(),
    description: v.optional(v.string()),
    category: goalCategoryValidator,
    targetDateKey: v.string(),
    subgoals: v.optional(v.array(subgoalInputValidator)),
  },
  returns: v.id("goals"),
  handler: async (ctx, args): Promise<Id<"goals">> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to create a goal.");
    }

    const title = sanitizeGoalTitle(args.title);
    if (title.length === 0) {
      throw new ConvexError("Goal title cannot be empty.");
    }

    const description = args.description?.trim() || undefined;
    const targetDateKey = isValidDateKey(args.targetDateKey)
      ? args.targetDateKey
      : fallbackTargetDateKey(14);

    const cleanedSubgoals = (args.subgoals ?? [])
      .map((s) => ({
        title: sanitizeSubgoalTitle(s.title),
        done: s.done ?? false,
      }))
      .filter((s) => s.title.length > 0);

    const finalSubgoals =
      cleanedSubgoals.length > 0
        ? cleanedSubgoals
        : [{ title: `Complete "${title}"`, done: false }];

    const now = Date.now();
    const totalSubgoals = finalSubgoals.length;
    const completedSubgoals = finalSubgoals.filter((s) => s.done).length;
    const isCompleted =
      totalSubgoals > 0 && completedSubgoals === totalSubgoals;

    const goalId = await ctx.db.insert("goals", {
      userId,
      title,
      description,
      category: args.category,
      targetDateKey,
      status: isCompleted ? "completed" : "active",
      completedAt: isCompleted ? now : undefined,
      totalSubgoals,
      completedSubgoals,
      updatedAt: now,
    });

    for (let i = 0; i < finalSubgoals.length; i++) {
      const step = finalSubgoals[i];
      await ctx.db.insert("subgoals", {
        goalId,
        userId,
        title: step.title,
        done: step.done,
        order: i,
        completedAt: step.done ? now : undefined,
      });
    }

    return goalId;
  },
});

/**
 * Update an existing goal and reconcile its sub-goals list atomically.
 */
export const update = mutation({
  args: {
    goalId: v.id("goals"),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(goalCategoryValidator),
    targetDateKey: v.optional(v.string()),
    subgoals: v.optional(v.array(subgoalInputValidator)),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to update a goal.");
    }

    const goal = await ctx.db.get("goals", args.goalId);
    if (goal === null || goal.userId !== userId) {
      throw new ConvexError("Goal not found.");
    }

    const now = Date.now();
    const nextTitle =
      args.title !== undefined ? sanitizeGoalTitle(args.title) : goal.title;
    if (nextTitle.length === 0) {
      throw new ConvexError("Goal title cannot be empty.");
    }

    const nextDescription =
      args.description !== undefined
        ? args.description.trim() || undefined
        : goal.description;
    const nextCategory = args.category ?? goal.category;
    const nextTargetDateKey =
      args.targetDateKey !== undefined && isValidDateKey(args.targetDateKey)
        ? args.targetDateKey
        : goal.targetDateKey;

    let totalSubgoals = goal.totalSubgoals;
    let completedSubgoals = goal.completedSubgoals;

    if (args.subgoals !== undefined) {
      const existingSubgoals = await ctx.db
        .query("subgoals")
        .withIndex("by_goalId_order", (q) => q.eq("goalId", args.goalId))
        .order("asc")
        .collect();
      const existingById = new Map(existingSubgoals.map((s) => [s._id, s]));

      const cleanedInputs = args.subgoals
        .map((s) => ({
          id: s.id,
          title: sanitizeSubgoalTitle(s.title),
          done: s.done,
        }))
        .filter((s) => s.title.length > 0);

      const keptIds = new Set<Id<"subgoals">>();

      for (let i = 0; i < cleanedInputs.length; i++) {
        const input = cleanedInputs[i];
        const existing = input.id ? existingById.get(input.id) : undefined;
        if (existing) {
          keptIds.add(existing._id);
          const nextDone = input.done ?? existing.done;
          await ctx.db.patch("subgoals", existing._id, {
            title: input.title,
            done: nextDone,
            order: i,
            completedAt: nextDone ? existing.completedAt ?? now : undefined,
          });
        } else {
          const done = input.done ?? false;
          await ctx.db.insert("subgoals", {
            goalId: args.goalId,
            userId,
            title: input.title,
            done,
            order: i,
            completedAt: done ? now : undefined,
          });
        }
      }

      for (const old of existingSubgoals) {
        if (!keptIds.has(old._id)) {
          await ctx.db.delete("subgoals", old._id);
        }
      }

      const refreshed = await ctx.db
        .query("subgoals")
        .withIndex("by_goalId_order", (q) => q.eq("goalId", args.goalId))
        .collect();
      totalSubgoals = refreshed.length;
      completedSubgoals = refreshed.filter((s) => s.done).length;
    }

    const isCompleted =
      totalSubgoals > 0 && completedSubgoals === totalSubgoals;

    await ctx.db.patch("goals", args.goalId, {
      title: nextTitle,
      description: nextDescription,
      category: nextCategory,
      targetDateKey: nextTargetDateKey,
      status: isCompleted ? "completed" : "active",
      completedAt: isCompleted ? goal.completedAt ?? now : undefined,
      totalSubgoals,
      completedSubgoals,
      updatedAt: now,
    });

    return null;
  },
});

/**
 * Toggle a single sub-goal's completion state and update parent goal counters atomically.
 */
export const toggleSubgoal = mutation({
  args: {
    goalId: v.id("goals"),
    subgoalId: v.id("subgoals"),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to update a sub-goal.");
    }

    const goal = await ctx.db.get("goals", args.goalId);
    if (goal === null || goal.userId !== userId) {
      throw new ConvexError("Goal not found.");
    }

    const subgoal = await ctx.db.get("subgoals", args.subgoalId);
    if (
      subgoal === null ||
      subgoal.userId !== userId ||
      subgoal.goalId !== args.goalId
    ) {
      throw new ConvexError("Sub-goal not found.");
    }

    const now = Date.now();
    const nextDone = !subgoal.done;

    await ctx.db.patch("subgoals", args.subgoalId, {
      done: nextDone,
      completedAt: nextDone ? now : undefined,
    });

    const allSubgoals = await ctx.db
      .query("subgoals")
      .withIndex("by_goalId_order", (q) => q.eq("goalId", args.goalId))
      .collect();
    const totalSubgoals = allSubgoals.length;
    const completedSubgoals = allSubgoals.filter((s) => s.done).length;
    const isCompleted =
      totalSubgoals > 0 && completedSubgoals === totalSubgoals;

    await ctx.db.patch("goals", args.goalId, {
      status: isCompleted ? "completed" : "active",
      completedAt: isCompleted ? goal.completedAt ?? now : undefined,
      totalSubgoals,
      completedSubgoals,
      updatedAt: now,
    });

    return null;
  },
});

/**
 * Permanently delete a goal and all of its sub-goals.
 */
export const remove = mutation({
  args: {
    goalId: v.id("goals"),
  },
  returns: v.null(),
  handler: async (ctx, args): Promise<null> => {
    const userId = await getAuthUserId(ctx);
    if (userId === null) {
      throw new ConvexError("You must be signed in to delete a goal.");
    }

    const goal = await ctx.db.get("goals", args.goalId);
    if (goal === null || goal.userId !== userId) {
      throw new ConvexError("Goal not found.");
    }

    const subgoals = await ctx.db
      .query("subgoals")
      .withIndex("by_goalId_order", (q) => q.eq("goalId", args.goalId))
      .collect();

    for (const subgoal of subgoals) {
      await ctx.db.delete("subgoals", subgoal._id);
    }

    await ctx.db.delete("goals", args.goalId);
    return null;
  },
});

export type AIGoalSnapshot = {
  id: Id<"goals">;
  title: string;
  description?: string;
  category: Doc<"goals">["category"];
  targetDateKey: string;
  status: Doc<"goals">["status"];
  subgoals: {
    id: Id<"subgoals">;
    title: string;
    done: boolean;
  }[];
};

/**
 * Compact goal list for Xelma's AI goal planner so it can target existing goals accurately.
 */
export const listForAI = internalQuery({
  args: {
    userId: v.id("users"),
  },
  handler: async (ctx, args): Promise<AIGoalSnapshot[]> => {
    const goals = await ctx.db
      .query("goals")
      .withIndex("by_userId", (q) => q.eq("userId", args.userId))
      .order("desc")
      .take(25);

    const visible = goals.filter((g) => g.status !== "archived");
    const hydrated = await Promise.all(
      visible.map((goal) => hydrateGoal(ctx, goal))
    );

    return hydrated.map((g) => ({
      id: g._id,
      title: g.title,
      description: g.description,
      category: g.category,
      targetDateKey: g.targetDateKey,
      status: g.status,
      subgoals: g.subgoals.map((s) => ({
        id: s._id,
        title: s.title,
        done: s.done,
      })),
    }));
  },
});

/**
 * Internal mutation called by Xelma's chat action to atomically create or update a goal.
 */
export const applyGoalActionInternal = internalMutation({
  args: {
    userId: v.id("users"),
    action: v.union(v.literal("create"), v.literal("update")),
    goalId: v.optional(v.id("goals")),
    title: v.optional(v.string()),
    description: v.optional(v.string()),
    category: v.optional(goalCategoryValidator),
    targetDateKey: v.optional(v.string()),
    subgoals: v.optional(
      v.array(
        v.object({
          id: v.optional(v.string()),
          title: v.string(),
          done: v.optional(v.boolean()),
        })
      )
    ),
  },
  returns: v.object({
    goalId: v.id("goals"),
    goalAction: v.union(v.literal("created"), v.literal("updated")),
  }),
  handler: async (
    ctx,
    args
  ): Promise<{ goalId: Id<"goals">; goalAction: "created" | "updated" }> => {
    const now = Date.now();

    if (args.action === "update" && args.goalId) {
      const existingGoal = await ctx.db.get("goals", args.goalId);
      if (
        existingGoal !== null &&
        existingGoal.userId === args.userId &&
        existingGoal.status !== "archived"
      ) {
        const nextTitle =
          args.title !== undefined && sanitizeGoalTitle(args.title).length > 0
            ? sanitizeGoalTitle(args.title)
            : existingGoal.title;
        const nextDescription =
          args.description !== undefined
            ? args.description.trim() || undefined
            : existingGoal.description;
        const nextCategory = args.category ?? existingGoal.category;
        const nextTargetDateKey =
          args.targetDateKey !== undefined &&
          isValidDateKey(args.targetDateKey)
            ? args.targetDateKey
            : existingGoal.targetDateKey;

        let totalSubgoals = existingGoal.totalSubgoals;
        let completedSubgoals = existingGoal.completedSubgoals;

        if (args.subgoals !== undefined) {
          const existingSubgoals = await ctx.db
            .query("subgoals")
            .withIndex("by_goalId_order", (q) => q.eq("goalId", existingGoal._id))
            .order("asc")
            .collect();
          const existingById = new Map<string, Doc<"subgoals">>(
            existingSubgoals.map((s) => [s._id, s])
          );
          const existingByLowerTitle = new Map<string, Doc<"subgoals">>(
            existingSubgoals.map((s) => [s.title.toLowerCase(), s])
          );

          const cleanedInputs = args.subgoals
            .map((s) => ({
              id: s.id,
              title: sanitizeSubgoalTitle(s.title),
              done: s.done,
            }))
            .filter((s) => s.title.length > 0);

          if (cleanedInputs.length > 0) {
            const keptIds = new Set<Id<"subgoals">>();

            for (let i = 0; i < cleanedInputs.length; i++) {
              const input = cleanedInputs[i];
              const matched =
                (input.id ? existingById.get(input.id) : undefined) ??
                existingByLowerTitle.get(input.title.toLowerCase());

              if (matched && !keptIds.has(matched._id)) {
                keptIds.add(matched._id);
                const nextDone = input.done ?? matched.done;
                await ctx.db.patch("subgoals", matched._id, {
                  title: input.title,
                  done: nextDone,
                  order: i,
                  completedAt: nextDone
                    ? matched.completedAt ?? now
                    : undefined,
                });
              } else {
                const done = input.done ?? false;
                await ctx.db.insert("subgoals", {
                  goalId: existingGoal._id,
                  userId: args.userId,
                  title: input.title,
                  done,
                  order: i,
                  completedAt: done ? now : undefined,
                });
              }
            }

            for (const old of existingSubgoals) {
              if (!keptIds.has(old._id)) {
                await ctx.db.delete("subgoals", old._id);
              }
            }

            const refreshed = await ctx.db
              .query("subgoals")
              .withIndex("by_goalId_order", (q) =>
                q.eq("goalId", existingGoal._id)
              )
              .collect();
            totalSubgoals = refreshed.length;
            completedSubgoals = refreshed.filter((s) => s.done).length;
          }
        }

        const isCompleted =
          totalSubgoals > 0 && completedSubgoals === totalSubgoals;

        await ctx.db.patch("goals", existingGoal._id, {
          title: nextTitle,
          description: nextDescription,
          category: nextCategory,
          targetDateKey: nextTargetDateKey,
          status: isCompleted ? "completed" : "active",
          completedAt: isCompleted
            ? existingGoal.completedAt ?? now
            : undefined,
          totalSubgoals,
          completedSubgoals,
          updatedAt: now,
        });

        return { goalId: existingGoal._id, goalAction: "updated" };
      }
    }

    // Create path (also safe fallback if update target was missing)
    const title = sanitizeGoalTitle(args.title ?? "New Goal") || "New Goal";
    const description = args.description?.trim() || undefined;
    const category = args.category ?? "Personal";
    const targetDateKey =
      args.targetDateKey && isValidDateKey(args.targetDateKey)
        ? args.targetDateKey
        : fallbackTargetDateKey(14);

    const cleanedSubgoals = (args.subgoals ?? [])
      .map((s) => ({
        title: sanitizeSubgoalTitle(s.title),
        done: s.done ?? false,
      }))
      .filter((s) => s.title.length > 0);

    const finalSubgoals =
      cleanedSubgoals.length > 0
        ? cleanedSubgoals
        : [{ title: `Complete "${title}"`, done: false }];

    const totalSubgoals = finalSubgoals.length;
    const completedSubgoals = finalSubgoals.filter((s) => s.done).length;
    const isCompleted =
      totalSubgoals > 0 && completedSubgoals === totalSubgoals;

    const goalId = await ctx.db.insert("goals", {
      userId: args.userId,
      title,
      description,
      category,
      targetDateKey,
      status: isCompleted ? "completed" : "active",
      completedAt: isCompleted ? now : undefined,
      totalSubgoals,
      completedSubgoals,
      updatedAt: now,
    });

    for (let i = 0; i < finalSubgoals.length; i++) {
      const step = finalSubgoals[i];
      await ctx.db.insert("subgoals", {
        goalId,
        userId: args.userId,
        title: step.title,
        done: step.done,
        order: i,
        completedAt: step.done ? now : undefined,
      });
    }

    return { goalId, goalAction: "created" };
  },
});

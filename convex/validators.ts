import { v } from "convex/values";

export const authProviderValidator = v.union(
  v.literal("google"),
  v.literal("apple")
);

export const themePreferenceValidator = v.union(
  v.literal("system"),
  v.literal("light"),
  v.literal("dark")
);

export const subscriptionPlanValidator = v.union(
  v.literal("free"),
  v.literal("pro")
);

export const subscriptionStatusValidator = v.union(
  v.literal("active"),
  v.literal("trialing"),
  v.literal("grace_period"),
  v.literal("expired"),
  v.literal("cancelled")
);

export const subscriptionStoreValidator = v.union(
  v.literal("app_store"),
  v.literal("play_store"),
  v.literal("stripe"),
  v.literal("promotional")
);

export const devicePlatformValidator = v.union(
  v.literal("ios"),
  v.literal("android"),
  v.literal("web")
);

export const calendarSyncProviderValidator = v.union(
  v.literal("google"),
  v.literal("outlook"),
  v.literal("none")
);

export const sessionSourceValidator = v.union(
  v.literal("chat"),
  v.literal("voice"),
  v.literal("insight"),
  v.literal("schedule"),
  v.literal("briefing")
);

export const chatRoleValidator = v.union(
  v.literal("user"),
  v.literal("assistant"),
  v.literal("system"),
  v.literal("tool")
);

export const chatInputModeValidator = v.union(
  v.literal("text"),
  v.literal("voice")
);

export const chatStatusValidator = v.union(
  v.literal("pending"),
  v.literal("searching"),
  v.literal("planning_goal"),
  v.literal("updating_schedule"),
  v.literal("streaming"),
  v.literal("complete"),
  v.literal("stopped"),
  v.literal("error")
);

export const chatGoalActionValidator = v.union(
  v.literal("created"),
  v.literal("updated")
);

export const chatSourceValidator = v.object({
  title: v.string(),
  url: v.string(),
  publishedDate: v.optional(v.string()),
});

export const chatFeedbackValidator = v.union(
  v.literal("like"),
  v.literal("dislike")
);

export const goalCategoryValidator = v.union(
  v.literal("Career"),
  v.literal("Health"),
  v.literal("Personal"),
  v.literal("Finance")
);

export const goalStatusValidator = v.union(
  v.literal("active"),
  v.literal("completed"),
  v.literal("archived")
);

export const scheduleCategoryValidator = v.union(
  v.literal("Work"),
  v.literal("Personal"),
  v.literal("Focus")
);

export const scheduleSourceValidator = v.union(
  v.literal("manual"),
  v.literal("ai"),
  v.literal("google_calendar"),
  v.literal("outlook")
);

export const connectedPlatformValidator = v.union(
  v.literal("gmail"),
  v.literal("x"),
  v.literal("linkedin"),
  v.literal("instagram"),
  v.literal("whatsapp"),
  v.literal("calendar"),
  v.literal("outlook"),
  v.literal("slack"),
  v.literal("youtube")
);

export const insightPlatformValidator = v.union(
  connectedPlatformValidator,
  v.literal("veda")
);

export const insightCategoryValidator = v.union(
  v.literal("Email"),
  v.literal("Socials"),
  v.literal("Calendar"),
  v.literal("Focus"),
  v.literal("Briefing")
);

export const insightKindValidator = v.union(
  v.literal("insight"),
  v.literal("daily_briefing"),
  v.literal("notification")
);

export const connectionStatusValidator = v.union(
  v.literal("connected"),
  v.literal("disconnected"),
  v.literal("expired"),
  v.literal("error")
);

export const memoryCategoryValidator = v.union(
  v.literal("preference"),
  v.literal("fact"),
  v.literal("person"),
  v.literal("routine"),
  v.literal("project"),
  v.literal("goal_context")
);

export const memorySourceValidator = v.union(
  v.literal("chat"),
  v.literal("voice"),
  v.literal("insight"),
  v.literal("schedule"),
  v.literal("goal"),
  v.literal("manual")
);

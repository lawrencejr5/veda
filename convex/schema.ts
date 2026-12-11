import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

import {
  authProviderValidator,
  calendarSyncProviderValidator,
  chatFeedbackValidator,
  chatGoalActionValidator,
  chatInputModeValidator,
  chatRoleValidator,
  chatSourceValidator,
  chatStatusValidator,
  connectedPlatformValidator,
  connectionStatusValidator,
  devicePlatformValidator,
  goalCategoryValidator,
  goalStatusValidator,
  insightCategoryValidator,
  insightKindValidator,
  insightPlatformValidator,
  memoryCategoryValidator,
  memorySourceValidator,
  scheduleCategoryValidator,
  scheduleSourceValidator,
  sessionSourceValidator,
  subscriptionPlanValidator,
  subscriptionStatusValidator,
  subscriptionStoreValidator,
  themePreferenceValidator,
} from "./validators";

export default defineSchema({
  /**
   * 1. USERS
   * App-level user profile, preferences, RevenueCat subscription state, and
   * Expo push tokens. Referenced by @convex-dev/auth v2 (`usersTable: "users"`).
   */
  users: defineTable({
    name: v.string(),
    displayName: v.optional(v.string()),
    email: v.optional(v.string()),
    emailVerifiedAt: v.optional(v.number()),
    avatarUrl: v.optional(v.string()),
    avatarStorageId: v.optional(v.id("_storage")),
    timezone: v.optional(v.string()),

    // Linked sign-in providers & stable Apple OIDC subject
    authProviders: v.optional(v.array(authProviderValidator)),
    appleSubject: v.optional(v.string()),

    // Subscription & RevenueCat entitlement state
    plan: subscriptionPlanValidator,
    revenueCatAppUserId: v.optional(v.string()),
    subscription: v.optional(
      v.object({
        entitlementId: v.string(),
        productId: v.string(),
        status: subscriptionStatusValidator,
        store: subscriptionStoreValidator,
        currentPeriodStartAt: v.optional(v.number()),
        currentPeriodEndAt: v.optional(v.number()),
        willRenew: v.boolean(),
        lastEventId: v.optional(v.string()),
        updatedAt: v.number(),
      })
    ),

    // Registered Expo push tokens across user devices
    pushTokens: v.optional(
      v.array(
        v.object({
          token: v.string(),
          platform: devicePlatformValidator,
          deviceId: v.optional(v.string()),
          enabled: v.boolean(),
          lastSeenAt: v.number(),
        })
      )
    ),

    // Profile, appearance & assistant settings
    preferences: v.object({
      theme: themePreferenceValidator,
      voiceResponses: v.boolean(),
      hapticsEnabled: v.boolean(),
      pushNotifications: v.boolean(),
      dailyBriefingTime: v.string(), // 24h "HH:mm" e.g. "07:30"
      memoryEnabled: v.boolean(),
      calendarSyncProvider: v.optional(calendarSyncProviderValidator),
    }),

    onboardingCompleted: v.boolean(),
    lastActiveAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_email", ["email"])
    .index("by_appleSubject", ["appleSubject"])
    .index("by_revenueCatAppUserId", ["revenueCatAppUserId"]),

  /**
   * 2. SESSIONS (Chat Conversation Threads)
   * Powers "Recent chats" in the drawer and groups `chats` messages.
   */
  sessions: defineTable({
    userId: v.id("users"),
    title: v.string(),
    summary: v.optional(v.string()),
    sourceType: sessionSourceValidator,
    sourceInsightId: v.optional(v.id("insights")),
    sourceScheduleId: v.optional(v.id("schedules")),
    isPinned: v.boolean(),
    isArchived: v.boolean(),
    messageCount: v.number(),
    lastMessagePreview: v.optional(v.string()),
    lastMessageAt: v.number(),
    updatedAt: v.number(),
  })
    .index("by_userId_lastMessageAt", ["userId", "lastMessageAt"])
    .index("by_userId_isArchived_lastMessageAt", [
      "userId",
      "isArchived",
      "lastMessageAt",
    ]),

  /**
   * 3. CHATS (Messages inside a Session)
   * Supports text & voice messages, streaming states, and OpenRouter metadata.
   */
  chats: defineTable({
    sessionId: v.id("sessions"),
    userId: v.id("users"),
    role: chatRoleValidator,
    content: v.string(),
    inputMode: chatInputModeValidator,
    status: chatStatusValidator,

    // Voice input / TTS output audio files in Convex Storage
    audioStorageId: v.optional(v.id("_storage")),
    audioDurationMs: v.optional(v.number()),

    // Optional links when a message acts on or creates domain entities
    relatedInsightId: v.optional(v.id("insights")),
    relatedScheduleId: v.optional(v.id("schedules")),
    scheduleUpdated: v.optional(v.boolean()),
    scheduleDateKey: v.optional(v.string()),
    relatedGoalId: v.optional(v.id("goals")),
    goalAction: v.optional(chatGoalActionValidator),

    // Optional web search sources attached to search-backed assistant replies
    sources: v.optional(v.array(chatSourceValidator)),

    // Optional user feedback (like / dislike) on assistant replies
    feedback: v.optional(chatFeedbackValidator),
    feedbackAt: v.optional(v.number()),

    // Optional AI tool calls & OpenRouter model/usage metadata
    toolCalls: v.optional(
      v.array(
        v.object({
          name: v.string(),
          argumentsJson: v.string(),
          resultJson: v.optional(v.string()),
        })
      )
    ),
    model: v.optional(v.string()),
    tokenUsage: v.optional(
      v.object({
        promptTokens: v.number(),
        completionTokens: v.number(),
        totalTokens: v.number(),
      })
    ),
    errorMessage: v.optional(v.string()),
  })
    .index("by_sessionId", ["sessionId"])
    .index("by_userId", ["userId"]),

  /**
   * 4. GOALS
   * Tracks user goals with denormalized subgoal counts for O(1) progress rings.
   */
  goals: defineTable({
    userId: v.id("users"),
    title: v.string(),
    description: v.optional(v.string()),
    category: goalCategoryValidator,
    targetDateKey: v.string(), // "YYYY-MM-DD"
    status: goalStatusValidator,
    completedAt: v.optional(v.number()),

    // Denormalized counters kept in sync by subgoal mutations
    totalSubgoals: v.number(),
    completedSubgoals: v.number(),

    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_status", ["userId", "status"])
    .index("by_userId_targetDateKey", ["userId", "targetDateKey"]),

  /**
   * 5. SUBGOALS (Milestones inside a Goal)
   * Rendered as the "Sub-goals" checklist in GoalDetailModal.
   */
  subgoals: defineTable({
    goalId: v.id("goals"),
    userId: v.id("users"),
    title: v.string(),
    done: v.boolean(),
    order: v.number(),
    dueDateKey: v.optional(v.string()), // "YYYY-MM-DD"
    completedAt: v.optional(v.number()),
  })
    .index("by_goalId_order", ["goalId", "order"])
    .index("by_userId", ["userId"]),

  /**
   * 6. SCHEDULES
   * Powers ExpandableCalendar, ScheduleTimeline, and Home TodayScheduleSection.
   */
  schedules: defineTable({
    userId: v.id("users"),
    title: v.string(),
    dateKey: v.string(), // "YYYY-MM-DD"
    startMinutes: v.number(), // Minutes from midnight (0..1439) for index sorting
    durationMinutes: v.number(),
    location: v.optional(v.string()),
    notes: v.optional(v.string()),
    category: scheduleCategoryValidator,
    completed: v.boolean(),
    completedAt: v.optional(v.number()),
    isPriority: v.boolean(),

    // Sync & cross-entity links
    source: scheduleSourceValidator,
    connectedAppId: v.optional(v.id("connectedApps")),
    externalEventId: v.optional(v.string()),
    linkedGoalId: v.optional(v.id("goals")),
    reminderMinutesBefore: v.optional(v.number()),

    updatedAt: v.number(),
  })
    .index("by_userId_dateKey_startMinutes", [
      "userId",
      "dateKey",
      "startMinutes",
    ])
    .index("by_userId_source_externalEventId", [
      "userId",
      "source",
      "externalEventId",
    ])
    .index("by_linkedGoalId", ["linkedGoalId"]),

  /**
   * 7. INSIGHTS
   * Unified feed for connected-app insights, daily briefings, and in-app
   * notifications (HomeHeader unread dot, Home AiInsightCard, InsightsScreen).
   */
  insights: defineTable({
    userId: v.id("users"),
    connectedAppId: v.optional(v.id("connectedApps")),
    kind: insightKindValidator,
    platform: insightPlatformValidator,
    category: insightCategoryValidator,
    sourceLabel: v.string(),
    sender: v.string(),
    title: v.string(),
    summary: v.string(),
    sourceSnippet: v.string(),
    actionLabel: v.string(),
    prompt: v.string(),

    isPriority: v.boolean(),
    read: v.boolean(),
    readAt: v.optional(v.number()),
    handled: v.boolean(),
    handledAt: v.optional(v.number()),
    dismissed: v.boolean(),

    // Daily briefing & audio support
    briefingDateKey: v.optional(v.string()), // "YYYY-MM-DD" when kind === "daily_briefing"
    audioStorageId: v.optional(v.id("_storage")),

    // Optional deep links for notifications / briefings
    relatedScheduleId: v.optional(v.id("schedules")),
    relatedGoalId: v.optional(v.id("goals")),

    // Deduplication & chronological sorting
    externalItemId: v.optional(v.string()),
    sourceTimestamp: v.number(),
    expiresAt: v.optional(v.number()),
  })
    .index("by_userId_dismissed_sourceTimestamp", [
      "userId",
      "dismissed",
      "sourceTimestamp",
    ])
    .index("by_userId_dismissed_category_sourceTimestamp", [
      "userId",
      "dismissed",
      "category",
      "sourceTimestamp",
    ])
    .index("by_userId_dismissed_isPriority_handled", [
      "userId",
      "dismissed",
      "isPriority",
      "handled",
    ])
    .index("by_userId_dismissed_read", ["userId", "dismissed", "read"])
    .index("by_userId_kind_briefingDateKey", [
      "userId",
      "kind",
      "briefingDateKey",
    ])
    .index("by_userId_platform_externalItemId", [
      "userId",
      "platform",
      "externalItemId",
    ]),

  /**
   * 8. CONNECTED APPS
   * Powers connected-apps.tsx, ConnectedAccountsStack, and OAuth token storage.
   * NOTE: Never return encrypted token fields from public queries.
   */
  connectedApps: defineTable({
    userId: v.id("users"),
    platform: connectedPlatformValidator,
    status: connectionStatusValidator,
    accountHandle: v.optional(v.string()),
    externalAccountId: v.optional(v.string()),

    // OAuth credentials (encrypted before storage)
    encryptedAccessToken: v.optional(v.string()),
    encryptedRefreshToken: v.optional(v.string()),
    tokenExpiresAt: v.optional(v.number()),
    scopes: v.optional(v.array(v.string())),

    // Incremental sync metadata
    lastSyncedAt: v.optional(v.number()),
    syncCursor: v.optional(v.string()),
    lastError: v.optional(v.string()),

    connectedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_userId", ["userId"])
    .index("by_userId_platform", ["userId", "platform"])
    .index("by_status_lastSyncedAt", ["status", "lastSyncedAt"]),

  /**
   * 9. MEMORIES
   * Veda's long-term personal memory store with hybrid keyword + vector search.
   * Embedding dimensions default to 1536 (compatible with OpenRouter embeddings
   * such as openai/text-embedding-3-small or MRL models configured to 1536 dims).
   */
  memories: defineTable({
    userId: v.id("users"),
    content: v.string(),
    category: memoryCategoryValidator,
    importance: v.number(), // 1..5 ranking weight
    sourceType: memorySourceValidator,
    sourceSessionId: v.optional(v.id("sessions")),
    sourceChatId: v.optional(v.id("chats")),

    embedding: v.optional(v.array(v.float64())),

    isActive: v.boolean(),
    lastAccessedAt: v.optional(v.number()),
    updatedAt: v.number(),
  })
    .index("by_userId_isActive", ["userId", "isActive"])
    .index("by_userId_category_isActive", ["userId", "category", "isActive"])
    .searchIndex("search_content", {
      searchField: "content",
      filterFields: ["userId", "category", "isActive"],
    })
    .vectorIndex("by_embedding", {
      vectorField: "embedding",
      dimensions: 1536,
      filterFields: ["userId", "category", "isActive"],
    }),
});

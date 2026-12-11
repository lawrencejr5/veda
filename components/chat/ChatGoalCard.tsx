import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useState } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import {
  getGoalProgress,
  getTimelineInfo,
  isGoalCompleted,
  mapConvexGoalToGoalItem,
  type GoalItem,
} from "@/components/goals/goalsData";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

type ChatGoalCardProps = {
  goalId: Id<"goals">;
  action?: "created" | "updated";
  onEdit?: (goal: GoalItem) => void;
};

export function ChatGoalCard({ goalId, action, onEdit }: ChatGoalCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const [expanded, setExpanded] = useState(false);

  const rawGoal = useQuery(api.goals.get, { goalId });
  const toggleSubgoalMutation = useMutation(
    api.goals.toggleSubgoal
  ).withOptimisticUpdate((localStore, args) => {
    const current = localStore.getQuery(api.goals.get, { goalId: args.goalId });
    if (!current) return;
    const nextSubgoals = current.subgoals.map((s) =>
      s._id === args.subgoalId ? { ...s, done: !s.done } : s
    );
    const completedCount = nextSubgoals.filter((s) => s.done).length;
    const isDone =
      nextSubgoals.length > 0 && completedCount === nextSubgoals.length;
    localStore.setQuery(
      api.goals.get,
      { goalId: args.goalId },
      {
        ...current,
        subgoals: nextSubgoals,
        completedSubgoals: completedCount,
        totalSubgoals: nextSubgoals.length,
        status: isDone ? "completed" : "active",
      }
    );
  });

  if (rawGoal === undefined) {
    return (
      <View
        style={[
          styles.loadingCard,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View
          style={[
            styles.skeletonBar,
            { backgroundColor: colors.surfaceMuted, width: "36%" },
          ]}
        />
        <View
          style={[
            styles.skeletonBar,
            { backgroundColor: colors.surfaceMuted, width: "74%", height: 14 },
          ]}
        />
      </View>
    );
  }

  if (rawGoal === null) {
    return (
      <View
        style={[
          styles.deletedPill,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <Ionicons name="flag-outline" size={13} color={colors.textMuted} />
        <Text style={[styles.deletedText, { color: colors.textMuted }]}>
          Goal removed
        </Text>
      </View>
    );
  }

  const goal = mapConvexGoalToGoalItem(rawGoal);
  const progress = getGoalProgress(goal);
  const completed = isGoalCompleted(goal);
  const timeline = getTimelineInfo(goal);
  const completedCount = goal.milestones.filter((m) => m.done).length;

  const accentColor = completed ? colors.secondary : colors.primary;
  const timelineColor = completed
    ? colors.secondary
    : timeline.isUrgent
      ? colors.primary
      : colors.textMuted;

  const hapticLight = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const hasSubgoals = goal.milestones.length > 0;
  const toggleExpanded = () => {
    if (!hasSubgoals) return;
    hapticLight();
    setExpanded((prev) => !prev);
  };

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
      ]}
    >
      {/* Top Meta Row */}
      <View style={styles.metaRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            expanded ? "Collapse sub-goals" : "Expand sub-goals"
          }
          onPress={toggleExpanded}
          style={styles.metaLeft}
        >
          <View
            style={[
              styles.categoryChip,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <Text
              style={[styles.categoryText, { color: colors.textSecondary }]}
            >
              {goal.category}
            </Text>
          </View>
          {action && (
            <Text style={[styles.actionBadge, { color: colors.textMuted }]}>
              · {action === "updated" ? "Updated" : "Added"}
            </Text>
          )}
        </Pressable>

        <View style={styles.metaRight}>
          <Text style={[styles.progressLabel, { color: accentColor }]}>
            {completedCount}/{goal.milestones.length}
          </Text>
          {onEdit && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Edit goal"
              hitSlop={6}
              onPress={() => {
                hapticLight();
                onEdit(goal);
              }}
              style={({ pressed }) => [
                styles.iconAction,
                {
                  backgroundColor: pressed
                    ? colors.surfaceMuted
                    : "transparent",
                },
              ]}
            >
              <Ionicons
                name="create-outline"
                size={15}
                color={colors.textSecondary}
              />
            </Pressable>
          )}
        </View>
      </View>

      {/* Pressable Card Body (Title, Timeline, Slim Progress Bar) */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          expanded ? "Hide sub-goals" : "Show sub-goals"
        }
        accessibilityState={{ expanded }}
        onPress={toggleExpanded}
        style={({ pressed }) => [
          styles.bodyPressable,
          { opacity: pressed && hasSubgoals ? 0.85 : 1 },
        ]}
      >
        <View style={styles.headerBlock}>
          <Text
            style={[
              styles.title,
              {
                color: colors.text,
                textDecorationLine: completed ? "line-through" : "none",
              },
            ]}
            numberOfLines={2}
          >
            {goal.title}
          </Text>

          <View style={styles.timelineRow}>
            <Ionicons
              name={completed ? "checkmark-circle" : "time-outline"}
              size={12.5}
              color={timelineColor}
            />
            <Text
              style={[styles.timelineText, { color: timelineColor }]}
              numberOfLines={1}
            >
              {timeline.label}
            </Text>
          </View>
        </View>

        {/* Slim Progress Bar */}
        <View
          style={[
            styles.progressTrack,
            { backgroundColor: colors.surfaceMuted },
          ]}
        >
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: accentColor,
                width: `${progress}%`,
              },
            ]}
          />
        </View>
      </Pressable>

      {/* Collapsible Sub-goals Checklist (expanded on demand) */}
      {expanded && hasSubgoals && (
        <View style={styles.subgoalsList}>
          {goal.milestones.map((step) => (
            <Pressable
              key={step.id}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: step.done }}
              onPress={() => {
                hapticLight();
                void toggleSubgoalMutation({
                  goalId,
                  subgoalId: step.id as Id<"subgoals">,
                }).catch(() => {});
              }}
              style={({ pressed }) => [
                styles.subgoalRow,
                { opacity: pressed ? 0.72 : 1 },
              ]}
            >
              <View
                style={[
                  styles.checkCircle,
                  {
                    backgroundColor: step.done
                      ? colors.secondary
                      : "transparent",
                    borderColor: step.done ? colors.secondary : colors.border,
                  },
                ]}
              >
                {step.done && (
                  <Ionicons
                    name="checkmark"
                    size={11}
                    color={colors.onSecondary}
                  />
                )}
              </View>
              <Text
                style={[
                  styles.subgoalText,
                  {
                    color: step.done ? colors.textMuted : colors.text,
                    textDecorationLine: step.done ? "line-through" : "none",
                  },
                ]}
              >
                {step.title}
              </Text>
            </Pressable>
          ))}
        </View>
      )}

      {/* Minimal Footer: Expand/Collapse Steps + View in Goals */}
      <View style={[styles.footerRow, { borderTopColor: colors.divider }]}>
        {hasSubgoals ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              expanded ? "Hide sub-goals" : "Show sub-goals"
            }
            accessibilityState={{ expanded }}
            onPress={toggleExpanded}
            style={({ pressed }) => [
              styles.footerLink,
              { opacity: pressed ? 0.7 : 1 },
            ]}
          >
            <Ionicons
              name={expanded ? "chevron-up" : "chevron-down"}
              size={14}
              color={colors.textSecondary}
            />
            <Text
              style={[styles.footerLinkText, { color: colors.textSecondary }]}
            >
              {expanded
                ? "Hide steps"
                : `Show steps (${completedCount}/${goal.milestones.length})`}
            </Text>
          </Pressable>
        ) : (
          <View />
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View in Goals"
          onPress={() => {
            hapticLight();
            router.navigate("/(drawer)/goals");
          }}
          style={({ pressed }) => [
            styles.footerLink,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[styles.footerLinkText, { color: colors.primary }]}>
            View in Goals
          </Text>
          <Ionicons name="arrow-forward" size={13} color={colors.primary} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  loadingCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 8,
    marginTop: 4,
  },
  skeletonBar: {
    height: 10,
    borderRadius: 5,
  },
  deletedPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  deletedText: {
    fontFamily: "font-medium",
    fontSize: 12,
  },
  card: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 9,
    marginTop: 4,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  metaLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryChip: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  categoryText: {
    fontFamily: "font-semibold",
    fontSize: 11,
  },
  actionBadge: {
    fontFamily: "font-medium",
    fontSize: 11.5,
  },
  metaRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  progressLabel: {
    fontFamily: "font-semibold",
    fontSize: 12,
  },
  iconAction: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  bodyPressable: {
    gap: 9,
  },
  headerBlock: {
    gap: 3,
  },
  title: {
    fontFamily: "font-semibold",
    fontSize: 15.5,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  timelineRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  timelineText: {
    fontFamily: "font-medium",
    fontSize: 12,
  },
  progressTrack: {
    height: 3.5,
    borderRadius: 999,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 999,
  },
  subgoalsList: {
    gap: 6,
    paddingTop: 2,
  },
  subgoalRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    paddingVertical: 2,
  },
  checkCircle: {
    width: 17,
    height: 17,
    borderRadius: 8.5,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 1.5,
  },
  subgoalText: {
    flex: 1,
    fontFamily: "font-regular",
    fontSize: 13.5,
    lineHeight: 19,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
    marginTop: 2,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 2,
  },
  footerLinkText: {
    fontFamily: "font-medium",
    fontSize: 12.5,
  },
});

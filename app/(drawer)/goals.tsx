import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { useMemo, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { GoalCard, type GoalRect } from "@/components/goals/GoalCard";
import { GoalDetailModal } from "@/components/goals/GoalDetailModal";
import {
  GoalEditorSheet,
  type GoalEditorSheetRef,
} from "@/components/goals/GoalEditorSheet";
import {
  GOAL_FILTERS,
  type GoalFilter,
  type GoalItem,
  isGoalCompleted,
  mapConvexGoalToGoalItem,
} from "@/components/goals/goalsData";
import { HomeHeader } from "@/components/home/HomeHeader";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export default function GoalsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();
  const goalEditorRef = useRef<GoalEditorSheetRef>(null);

  const rawGoals = useQuery(api.goals.list);
  const toggleSubgoalMutation = useMutation(
    api.goals.toggleSubgoal
  ).withOptimisticUpdate((localStore, args) => {
    const current = localStore.getQuery(api.goals.list, {});
    if (!current) return;
    localStore.setQuery(
      api.goals.list,
      {},
      current.map((goal) => {
        if (goal._id !== args.goalId) return goal;
        const nextSubgoals = goal.subgoals.map((s) =>
          s._id === args.subgoalId ? { ...s, done: !s.done } : s
        );
        const completedCount = nextSubgoals.filter((s) => s.done).length;
        const isDone =
          nextSubgoals.length > 0 && completedCount === nextSubgoals.length;
        return {
          ...goal,
          subgoals: nextSubgoals,
          completedSubgoals: completedCount,
          totalSubgoals: nextSubgoals.length,
          status: isDone ? "completed" : "active",
        };
      })
    );
  });

  const removeGoalMutation = useMutation(
    api.goals.remove
  ).withOptimisticUpdate((localStore, args) => {
    const current = localStore.getQuery(api.goals.list, {});
    if (!current) return;
    localStore.setQuery(
      api.goals.list,
      {},
      current.filter((g) => g._id !== args.goalId)
    );
  });

  const [selectedFilter, setSelectedFilter] = useState<GoalFilter>("All");
  const [selectedGoalState, setSelectedGoalState] = useState<{
    id: string;
    rect: GoalRect;
  } | null>(null);

  const goals = useMemo<GoalItem[]>(
    () => (rawGoals ?? []).map(mapConvexGoalToGoalItem),
    [rawGoals]
  );

  const isLoading = rawGoals === undefined;

  const selectedGoal = useMemo(
    () => goals.find((g) => g.id === selectedGoalState?.id) ?? null,
    [goals, selectedGoalState]
  );

  const filteredGoals = useMemo(() => {
    return goals.filter((goal) => {
      const done = isGoalCompleted(goal);
      if (selectedFilter === "Active") return !done;
      if (selectedFilter === "Completed") return done;
      return true;
    });
  }, [goals, selectedFilter]);

  const hapticLight = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleToggleMilestone = (goalId: string, milestoneId: string) => {
    void toggleSubgoalMutation({
      goalId: goalId as Id<"goals">,
      subgoalId: milestoneId as Id<"subgoals">,
    }).catch(() => {
      Alert.alert("Update failed", "Could not update that step. Please try again.");
    });
  };

  const handleDeleteGoal = (goalId: string) => {
    void removeGoalMutation({ goalId: goalId as Id<"goals"> }).catch(() => {
      Alert.alert("Delete failed", "Could not delete that goal. Please try again.");
    });
  };

  const handleOpenCreateSheet = () => {
    hapticLight();
    goalEditorRef.current?.present();
  };

  const handleEditGoal = (goal: GoalItem) => {
    goalEditorRef.current?.present(goal);
  };

  const handleAskXelma = () => {
    hapticLight();
    router.navigate({ pathname: "/(drawer)", params: { sessionId: "" } });
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <HomeHeader
        title="Goals"
        showBrandDot={false}
        onPressNotifications={() =>
          Alert.alert("Notifications", "You have no new notifications.")
        }
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 96 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Status Filter Pills (shown once user has goals) */}
        {goals.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterRow}
          >
            {GOAL_FILTERS.map((filter) => {
              const active = filter === selectedFilter;
              return (
                <Pressable
                  key={filter}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => {
                    hapticLight();
                    setSelectedFilter(filter);
                  }}
                  style={({ pressed }) => [
                    styles.filterPill,
                    {
                      backgroundColor: active ? colors.accent : colors.surface,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.filterText,
                      {
                        color: active ? colors.onAccent : colors.textSecondary,
                        fontFamily: active ? "font-semibold" : "font-medium",
                      },
                    ]}
                  >
                    {filter}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Goals List / Loading / Empty State */}
        <View style={styles.list}>
          {isLoading ? (
            <>
              <View
                style={[
                  styles.skeletonCard,
                  { backgroundColor: colors.surface },
                ]}
              >
                <View style={styles.skeletonLeft}>
                  <View
                    style={[
                      styles.skeletonLine,
                      { width: 64, height: 18, backgroundColor: colors.surfaceMuted },
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonLine,
                      { width: "85%", height: 18, backgroundColor: colors.surfaceMuted },
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonLine,
                      { width: "50%", height: 12, backgroundColor: colors.surfaceMuted },
                    ]}
                  />
                </View>
                <View
                  style={[
                    styles.skeletonRing,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                />
              </View>
              <View
                style={[
                  styles.skeletonCard,
                  { backgroundColor: colors.surface, opacity: 0.65 },
                ]}
              >
                <View style={styles.skeletonLeft}>
                  <View
                    style={[
                      styles.skeletonLine,
                      { width: 58, height: 18, backgroundColor: colors.surfaceMuted },
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonLine,
                      { width: "70%", height: 18, backgroundColor: colors.surfaceMuted },
                    ]}
                  />
                  <View
                    style={[
                      styles.skeletonLine,
                      { width: "44%", height: 12, backgroundColor: colors.surfaceMuted },
                    ]}
                  />
                </View>
                <View
                  style={[
                    styles.skeletonRing,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                />
              </View>
            </>
          ) : goals.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <Ionicons
                  name="flag-outline"
                  size={24}
                  color={colors.primary}
                />
              </View>

              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No goals yet
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                Tell Xelma what you want to achieve and she&apos;ll turn it into
                clear steps, or create one yourself.
              </Text>

              <View style={styles.emptyActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Plan a goal with Xelma"
                  onPress={handleAskXelma}
                  style={({ pressed }) => [
                    styles.emptyPrimaryBtn,
                    {
                      backgroundColor: colors.primary,
                      opacity: pressed ? 0.88 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="sparkles-outline"
                    size={16}
                    color={colors.onPrimary}
                  />
                  <Text
                    style={[
                      styles.emptyPrimaryText,
                      { color: colors.onPrimary },
                    ]}
                  >
                    Ask Xelma
                  </Text>
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add goal manually"
                  onPress={handleOpenCreateSheet}
                  style={({ pressed }) => [
                    styles.emptySecondaryBtn,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      opacity: pressed ? 0.82 : 1,
                    },
                  ]}
                >
                  <Ionicons name="add" size={17} color={colors.text} />
                  <Text
                    style={[
                      styles.emptySecondaryText,
                      { color: colors.text },
                    ]}
                  >
                    New goal
                  </Text>
                </Pressable>
              </View>
            </View>
          ) : filteredGoals.length === 0 ? (
            <View style={styles.filterEmpty}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <Ionicons
                  name={
                    selectedFilter === "Completed"
                      ? "checkmark-circle-outline"
                      : "flag-outline"
                  }
                  size={22}
                  color={colors.textSecondary}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {selectedFilter === "Completed"
                  ? "No completed goals yet"
                  : "All caught up"}
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                {selectedFilter === "Completed"
                  ? "Check off every sub-goal on a goal to mark it complete."
                  : "You've completed all your active goals. Tap + to start a new one."}
              </Text>
            </View>
          ) : (
            filteredGoals.map((goal) => (
              <GoalCard
                key={goal.id}
                goal={goal}
                hidden={selectedGoalState?.id === goal.id}
                onPress={(g, rect) =>
                  setSelectedGoalState({ id: g.id, rect })
                }
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* Floating Add Goal Button */}
      <View
        pointerEvents="box-none"
        style={[styles.fabWrap, { bottom: insets.bottom + 20 }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add new goal"
          onPress={handleOpenCreateSheet}
          style={({ pressed }) => [
            styles.fab,
            {
              backgroundColor: colors.accent,
              shadowColor: colors.shadow,
              transform: [{ scale: pressed ? 0.93 : 1 }],
            },
          ]}
        >
          <Ionicons name="add" size={26} color={colors.onAccent} />
        </Pressable>
      </View>

      <GoalDetailModal
        goal={selectedGoal}
        originRect={selectedGoalState?.rect ?? null}
        onClose={() => setSelectedGoalState(null)}
        onToggleMilestone={handleToggleMilestone}
        onEditGoal={handleEditGoal}
        onDeleteGoal={handleDeleteGoal}
      />

      <GoalEditorSheet ref={goalEditorRef} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    paddingTop: 4,
    gap: 14,
  },
  filterRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterPill: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  filterText: {
    fontSize: 14,
  },
  list: {
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 2,
  },
  skeletonCard: {
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 20,
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  skeletonLeft: {
    flex: 1,
    gap: 10,
  },
  skeletonLine: {
    borderRadius: 8,
  },
  skeletonRing: {
    width: 68,
    height: 68,
    borderRadius: 34,
  },
  emptyCard: {
    alignItems: "center",
    borderRadius: 28,
    borderWidth: 1,
    paddingHorizontal: 24,
    paddingVertical: 36,
    marginTop: 18,
    gap: 10,
  },
  filterEmpty: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIcon: {
    width: 54,
    height: 54,
    borderRadius: 27,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: "font-bold",
    fontSize: 18,
    letterSpacing: -0.3,
    textAlign: "center",
  },
  emptySubtitle: {
    fontFamily: "font-regular",
    fontSize: 14,
    lineHeight: 20,
    textAlign: "center",
    maxWidth: 280,
  },
  emptyActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 10,
  },
  emptyPrimaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 999,
  },
  emptyPrimaryText: {
    fontFamily: "font-semibold",
    fontSize: 14,
  },
  emptySecondaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptySecondaryText: {
    fontFamily: "font-semibold",
    fontSize: 14,
  },
  fabWrap: {
    position: "absolute",
    right: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 6,
  },
});

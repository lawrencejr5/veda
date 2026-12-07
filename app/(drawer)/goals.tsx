import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { AddGoalModal } from '@/components/goals/AddGoalModal';
import { GoalCard, type GoalRect } from '@/components/goals/GoalCard';
import { GoalDetailModal } from '@/components/goals/GoalDetailModal';
import {
  createInitialGoals,
  GOAL_FILTERS,
  type GoalFilter,
  type GoalItem,
  isGoalCompleted,
} from '@/components/goals/goalsData';
import { HomeHeader } from '@/components/home/HomeHeader';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function GoalsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();

  const [goals, setGoals] = useState<GoalItem[]>(() => createInitialGoals());
  const [selectedFilter, setSelectedFilter] = useState<GoalFilter>('All');
  const [selectedGoalState, setSelectedGoalState] = useState<{
    id: string;
    rect: GoalRect;
  } | null>(null);
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);

  const selectedGoal = useMemo(
    () => goals.find((g) => g.id === selectedGoalState?.id) ?? null,
    [goals, selectedGoalState]
  );

  const filteredGoals = useMemo(() => {
    return goals.filter((goal) => {
      const done = isGoalCompleted(goal);
      if (selectedFilter === 'Active') return !done;
      if (selectedFilter === 'Completed') return done;
      return true;
    });
  }, [goals, selectedFilter]);

  const handleToggleMilestone = (goalId: string, milestoneId: string) => {
    setGoals((prev) =>
      prev.map((goal) =>
        goal.id === goalId
          ? {
              ...goal,
              milestones: goal.milestones.map((m) =>
                m.id === milestoneId ? { ...m, done: !m.done } : m
              ),
            }
          : goal
      )
    );
  };

  const handleDeleteGoal = (goalId: string) => {
    setGoals((prev) => prev.filter((goal) => goal.id !== goalId));
  };

  const handleAddGoal = (newGoal: Omit<GoalItem, 'id'>) => {
    const created: GoalItem = {
      ...newGoal,
      id: `goal-${Date.now()}`,
    };
    setGoals((prev) => [created, ...prev]);
  };

  const handleOpenAddModal = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    setIsAddModalVisible(true);
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <HomeHeader
        title="Goals"
        showBrandDot={false}
        onPressNotifications={() =>
          Alert.alert('Notifications', 'You have no new notifications.')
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
        {/* Status Filter Pills */}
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
                  if (Platform.OS !== 'web') {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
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
                      fontFamily: active ? 'font-semibold' : 'font-medium',
                    },
                  ]}
                >
                  {filter}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Goals List */}
        <View style={styles.list}>
          {filteredGoals.length === 0 ? (
            <View style={styles.empty}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <Ionicons
                  name="flag-outline"
                  size={22}
                  color={colors.textSecondary}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                No {selectedFilter.toLowerCase()} goals
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                Tap + to set a new goal and timeline.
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
          onPress={handleOpenAddModal}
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
        onDeleteGoal={handleDeleteGoal}
      />

      <AddGoalModal
        visible={isAddModalVisible}
        onClose={() => setIsAddModalVisible(false)}
        onAdd={handleAddGoal}
      />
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
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: {
    fontSize: 14,
  },
  list: {
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 2,
  },
  empty: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 48,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: 'font-semibold',
    fontSize: 16.5,
  },
  emptySubtitle: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
  },
  fabWrap: {
    position: 'absolute',
    right: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 6,
  },
});

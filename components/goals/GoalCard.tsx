import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { type ComponentRef, useRef } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { CircularProgress } from '@/components/goals/CircularProgress';
import {
  getGoalProgress,
  getTimelineInfo,
  type GoalItem,
  isGoalCompleted,
} from '@/components/goals/goalsData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export type GoalRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

type GoalCardBodyProps = {
  goal: GoalItem;
  animateRing?: boolean;
};

/** Card contents. Shared by the list card and the expanding overlay. */
export function GoalCardBody({ goal, animateRing = true }: GoalCardBodyProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const progress = getGoalProgress(goal);
  const completed = isGoalCompleted(goal);
  const timeline = getTimelineInfo(goal);
  const completedSteps = goal.milestones.filter((m) => m.done).length;

  const timelineColor = completed
    ? colors.secondary
    : timeline.isUrgent
      ? colors.primary
      : colors.textSecondary;

  return (
    <View style={styles.body}>
      <View style={styles.left}>
        <View
          style={[styles.categoryPill, { backgroundColor: colors.surfaceMuted }]}
        >
          <Text style={[styles.categoryText, { color: colors.textSecondary }]}>
            {goal.category}
          </Text>
        </View>

        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              textDecorationLine: completed ? 'line-through' : 'none',
            },
          ]}
          numberOfLines={2}
        >
          {goal.title}
        </Text>

        <View style={styles.timelineRow}>
          <Ionicons
            name={completed ? 'checkmark-circle' : 'time-outline'}
            size={14}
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

      <View style={styles.right}>
        <CircularProgress
          progress={progress}
          size={72}
          strokeWidth={7}
          trackColor={colors.surfaceMuted}
          progressColor={completed ? colors.secondary : colors.primary}
          animateOnMount={animateRing}
        >
          <Text style={[styles.percent, { color: colors.text }]}>
            {progress}%
          </Text>
        </CircularProgress>
        <Text style={[styles.steps, { color: colors.textMuted }]}>
          {completedSteps}/{goal.milestones.length} steps
        </Text>
      </View>
    </View>
  );
}

type GoalCardProps = {
  goal: GoalItem;
  hidden?: boolean;
  onPress: (goal: GoalItem, rect: GoalRect) => void;
};

export function GoalCard({ goal, hidden = false, onPress }: GoalCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const cardRef = useRef<ComponentRef<typeof View>>(null);

  const completed = isGoalCompleted(goal);

  const handlePress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    cardRef.current?.measureInWindow((x, y, width, height) => {
      onPress(goal, { x, y, width, height });
    });
  };

  return (
    <Pressable
      ref={cardRef}
      accessibilityRole="button"
      accessibilityLabel={`${goal.title}, ${getGoalProgress(goal)}% complete`}
      onPress={handlePress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          opacity: hidden ? 0 : completed ? 0.75 : pressed ? 0.92 : 1,
          transform: [{ scale: pressed ? 0.99 : 1 }],
        },
      ]}
    >
      <GoalCardBody goal={goal} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
  },
  body: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingHorizontal: 20,
    paddingVertical: 18,
  },
  left: {
    flex: 1,
    gap: 10,
    alignItems: 'flex-start',
  },
  categoryPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  categoryText: {
    fontFamily: 'font-semibold',
    fontSize: 11.5,
  },
  title: {
    fontFamily: 'font-bold',
    fontSize: 18,
    lineHeight: 23,
    letterSpacing: -0.4,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  timelineText: {
    fontFamily: 'font-medium',
    fontSize: 12.5,
  },
  right: {
    alignItems: 'center',
    gap: 8,
  },
  percent: {
    fontFamily: 'font-bold',
    fontSize: 15,
    letterSpacing: -0.3,
  },
  steps: {
    fontFamily: 'font-regular',
    fontSize: 11.5,
  },
});

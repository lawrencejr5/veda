import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from 'convex/react';
import * as Haptics from 'expo-haptics';
import { useCallback, useMemo, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import {
  AiInsightCard,
  type AiInsightItem,
} from '@/components/home/AiInsightCard';
import {
  TodayScheduleSection,
  type ScheduleEvent,
} from '@/components/home/TodayScheduleSection';
import {
  formatMinutesToTime,
  toDateKey,
} from '@/components/schedules/scheduleData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { api } from '@/convex/_generated/api';

export const PEEK_TRAY_HEIGHT = 112;

const SPRING_CONFIG = {
  damping: 22,
  stiffness: 220,
  mass: 0.9,
};

type HomePeekTrayProps = {
  containerHeight: number;
  isExpanded: boolean;
  expandProgress: SharedValue<number>;
  onToggleExpand: (nextExpanded: boolean) => void;
  onPressInsight: (insight: AiInsightItem) => void;
  onPressEvent: (event: ScheduleEvent) => void;
};

export function HomePeekTray({
  containerHeight,
  isExpanded,
  expandProgress,
  onToggleExpand,
  onPressInsight,
  onPressEvent,
}: HomePeekTrayProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const todaySchedules = useQuery(api.schedules.listByDate, {
    dateKey: todayKey,
  });

  const peekScheduleSummary = useMemo(() => {
    const items = todaySchedules ?? [];
    if (items.length === 0) {
      return { text: 'Nothing scheduled today', tag: 'Schedule' };
    }
    const pending = items.filter((s) => !s.completed);
    const nextItem = pending[0] ?? items[0];
    const remaining = Math.max(0, (pending.length || items.length) - 1);
    return {
      text: `${formatMinutesToTime(nextItem.startMinutes)} · ${nextItem.title}`,
      tag: remaining > 0 ? `+${remaining} more` : 'Today',
    };
  }, [todaySchedules]);

  const [isSwipingInsight, setIsSwipingInsight] = useState(false);

  const expandedHeight = Math.max(containerHeight - 8, PEEK_TRAY_HEIGHT + 240);
  const travelDistance = Math.max(expandedHeight - PEEK_TRAY_HEIGHT, 1);

  const dragStartProgress = useSharedValue(0);

  const triggerHaptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const commitExpanded = useCallback(
    (next: boolean) => {
      triggerHaptic();
      onToggleExpand(next);
    },
    [onToggleExpand, triggerHaptic]
  );

  const handlePressChevron = () => {
    const next = !isExpanded;
    expandProgress.set(withSpring(next ? 1 : 0, SPRING_CONFIG));
    commitExpanded(next);
  };

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .activeOffsetY([-6, 6])
        .failOffsetX([-20, 20])
        .onStart(() => {
          dragStartProgress.set(expandProgress.get());
        })
        .onUpdate((event) => {
          const deltaProgress = -event.translationY / travelDistance;
          const next = Math.min(
            Math.max(dragStartProgress.get() + deltaProgress, 0),
            1
          );
          expandProgress.set(next);
        })
        .onEnd((event) => {
          const current = expandProgress.get();
          const shouldExpand =
            event.velocityY < -280 ||
            (event.velocityY <= 280 && current > 0.42);
          expandProgress.set(withSpring(shouldExpand ? 1 : 0, SPRING_CONFIG));
          scheduleOnRN(commitExpanded, shouldExpand);
        }),
    [dragStartProgress, expandProgress, travelDistance, commitExpanded]
  );

  const trayAnimatedStyle = useAnimatedStyle(() => {
    const progress = expandProgress.get();
    return {
      height: interpolate(
        progress,
        [0, 1],
        [PEEK_TRAY_HEIGHT, expandedHeight],
        Extrapolation.CLAMP
      ),
    };
  });

  const chevronAnimatedStyle = useAnimatedStyle(() => {
    const progress = expandProgress.get();
    return {
      transform: [
        {
          rotate: `${interpolate(
            progress,
            [0, 1],
            [0, 180],
            Extrapolation.CLAMP
          )}deg`,
        },
      ],
    };
  });

  const peekPreviewStyle = useAnimatedStyle(() => {
    const progress = expandProgress.get();
    return {
      opacity: interpolate(progress, [0, 0.25], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(
            progress,
            [0, 0.3],
            [0, -8],
            Extrapolation.CLAMP
          ),
        },
      ],
    };
  });

  const expandedContentStyle = useAnimatedStyle(() => {
    const progress = expandProgress.get();
    return {
      opacity: interpolate(progress, [0.2, 0.75], [0, 1], Extrapolation.CLAMP),
    };
  });

  return (
    <Animated.View
      style={[
        styles.trayContainer,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.shadow,
        },
        trayAnimatedStyle,
      ]}
    >
      {/* Draggable & Tappable Chevron Header */}
      <GestureDetector gesture={panGesture}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isExpanded
              ? 'Collapse insights and schedule'
              : 'Expand insights and schedule'
          }
          onPress={handlePressChevron}
          style={styles.handleHeader}
        >
          <View
            style={[
              styles.chevronBadge,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <Animated.View style={chevronAnimatedStyle}>
              <Ionicons
                name="chevron-up"
                size={16}
                color={colors.text}
              />
            </Animated.View>
          </View>
          <Text style={[styles.handleLabel, { color: colors.textMuted }]}>
            {isExpanded ? 'Hide overview' : 'Insights & Today'}
          </Text>
        </Pressable>
      </GestureDetector>

      {/* Collapsed Peek Preview (Visible at rest right above chat input) */}
      <Animated.View
        pointerEvents={isExpanded ? 'none' : 'auto'}
        style={[styles.peekOverlay, peekPreviewStyle]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open AI insights and today's schedule"
          onPress={handlePressChevron}
          style={styles.peekRows}
        >
          <View
            style={[
              styles.peekPill,
              { backgroundColor: colors.background, borderColor: colors.divider },
            ]}
          >
            <View
              style={[styles.peekDot, { backgroundColor: colors.secondary }]}
            />
            <Text
              style={[styles.peekText, { color: colors.text }]}
              numberOfLines={1}
            >
              NJFP verification docs due 5:00 PM
            </Text>
            <Text style={[styles.peekTag, { color: colors.textMuted }]}>
              Insight
            </Text>
          </View>

          <View
            style={[
              styles.peekPill,
              { backgroundColor: colors.background, borderColor: colors.divider },
            ]}
          >
            <View
              style={[styles.peekDot, { backgroundColor: colors.primary }]}
            />
            <Text
              style={[styles.peekText, { color: colors.text }]}
              numberOfLines={1}
            >
              {peekScheduleSummary.text}
            </Text>
            <Text style={[styles.peekTag, { color: colors.textMuted }]}>
              {peekScheduleSummary.tag}
            </Text>
          </View>
        </Pressable>
      </Animated.View>

      {/* Expanded Content: Swipeable AI Insights Stack + Today's Schedule */}
      <Animated.View
        pointerEvents={isExpanded ? 'auto' : 'none'}
        style={[styles.expandedBody, expandedContentStyle]}
      >
        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.expandedScrollContent}
          scrollEnabled={!isSwipingInsight}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <AiInsightCard
            onPressInsight={onPressInsight}
            onSwipeStateChange={setIsSwipingInsight}
          />
          <TodayScheduleSection onPressEvent={onPressEvent} />
        </ScrollView>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  trayContainer: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 2,
    borderRadius: 26,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 6,
  },
  flex: {
    flex: 1,
  },
  handleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingTop: 10,
    paddingBottom: 6,
    paddingHorizontal: 16,
  },
  chevronBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handleLabel: {
    fontFamily: 'font-medium',
    fontSize: 12,
    letterSpacing: -0.1,
  },
  peekOverlay: {
    position: 'absolute',
    top: 40,
    left: 10,
    right: 10,
  },
  peekRows: {
    gap: 5,
  },
  peekPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
  },
  peekDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  peekText: {
    flex: 1,
    fontFamily: 'font-medium',
    fontSize: 12.5,
  },
  peekTag: {
    fontFamily: 'font-regular',
    fontSize: 11,
  },
  expandedBody: {
    flex: 1,
  },
  expandedScrollContent: {
    paddingTop: 6,
    paddingBottom: 18,
    gap: 18,
  },
});

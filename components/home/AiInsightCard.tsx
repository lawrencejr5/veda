import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useCallback, useLayoutEffect, useMemo, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export type AiInsightItem = {
  id: string;
  source: string;
  timeAgo: string;
  message: string;
  actionLabel: string;
  prompt: string;
};

const DEFAULT_INSIGHTS: AiInsightItem[] = [
  {
    id: 'insight-njfp',
    source: 'Email · NJFP',
    timeAgo: '12m ago',
    message:
      'Hey, you got an email from NJFP telling you to submit your verification documents before 5:00 PM today.',
    actionLabel: 'Draft reply with Veda',
    prompt:
      'Help me review the NJFP email and draft my document submission.',
  },
  {
    id: 'insight-conflict',
    source: 'Calendar · Conflict',
    timeAgo: '38m ago',
    message:
      'Your 11:30 AM product design sync overlaps with a tentative call invite—want me to propose 2:00 PM instead?',
    actionLabel: 'Reschedule invite',
    prompt:
      'Help me move the tentative 11:30 AM call invite to 2:00 PM today.',
  },
  {
    id: 'insight-focus',
    source: 'Focus · Weekly trend',
    timeAgo: '2h ago',
    message:
      'You complete 2× more deep work before noon. Blocking 9:00–11:00 AM tomorrow keeps your focus streak alive.',
    actionLabel: 'Block focus time',
    prompt:
      'Block 9:00 to 11:00 AM tomorrow on my schedule for deep work.',
  },
  {
    id: 'insight-messages',
    source: 'Messages · Summary',
    timeAgo: '4h ago',
    message:
      'You have 3 unread messages from the Veda team about the onboarding copy—mostly ready for your sign-off.',
    actionLabel: 'Summarize thread',
    prompt:
      'Summarize the 3 unread messages from the Veda team about onboarding copy.',
  },
];

const CARD_HEIGHT = 150;
const PEEK_OFFSET = 14;
const PEEK_SCALE = 0.97;
const PEEK_OPACITY = 0.92;

const SWIPE_APEX = 96;
const SWIPE_THRESHOLD = 40;
const VELOCITY_THRESHOLD = 360;

type InsightCardContentProps = {
  insight: AiInsightItem;
  isBackCard?: boolean;
};

function InsightCardContent({
  insight,
  isBackCard = false,
}: InsightCardContentProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  return (
    <View style={styles.cardInner}>
      <View style={styles.topRow}>
        <View style={styles.sourceGroup}>
          <View
            style={[
              styles.sparkleBadge,
              {
                backgroundColor: isBackCard
                  ? colors.surfaceMuted
                  : colors.secondary,
              },
            ]}
          >
            <Ionicons
              name="sparkles"
              size={13}
              color={isBackCard ? colors.textSecondary : colors.onSecondary}
            />
          </View>
          <Text style={[styles.sourceText, { color: colors.text }]}>
            {insight.source}
          </Text>
        </View>

        <Text style={[styles.timeText, { color: colors.textMuted }]}>
          {insight.timeAgo}
        </Text>
      </View>

      <Text
        style={[styles.messageText, { color: colors.textSecondary }]}
        numberOfLines={2}
      >
        {insight.message}
      </Text>

      <View style={styles.footerRow}>
        <View
          style={[
            styles.actionPill,
            { backgroundColor: colors.secondaryContainer },
          ]}
        >
          <Text
            style={[
              styles.actionPillText,
              { color: colors.onSecondaryContainer },
            ]}
          >
            {insight.actionLabel}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={12}
            color={colors.onSecondaryContainer}
          />
        </View>

        <View style={styles.swipeHint}>
          <Ionicons
            name="swap-vertical-outline"
            size={13}
            color={colors.textMuted}
          />
        </View>
      </View>
    </View>
  );
}

type AiInsightCardProps = {
  insights?: AiInsightItem[];
  onPressInsight?: (insight: AiInsightItem) => void;
  onSwipeStateChange?: (isSwiping: boolean) => void;
};

export function AiInsightCard({
  insights = DEFAULT_INSIGHTS,
  onPressInsight,
  onSwipeStateChange,
}: AiInsightCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [activeIndex, setActiveIndex] = useState(0);
  const [swipeDir, setSwipeDir] = useState<'next' | 'prev'>('next');

  const dragY = useSharedValue(0);
  const tuckProgress = useSharedValue(0);
  const isSwapped = useSharedValue(false);
  const dirSV = useSharedValue<'next' | 'prev'>('next');
  const isAnimating = useSharedValue(false);

  const count = insights.length;
  const frontInsight = insights[activeIndex % count];
  const nextInsight = insights[(activeIndex + 1) % count];
  const prevInsight = insights[(activeIndex - 1 + count) % count];
  const backInsight = swipeDir === 'prev' ? prevInsight : nextInsight;

  // Reset shared values synchronously after React commits the new activeIndex
  // so there is zero 1-frame snap-back flash.
  useLayoutEffect(() => {
    dragY.set(0);
    tuckProgress.set(0);
    isSwapped.set(false);
    dirSV.set('next');
    isAnimating.set(false);
  }, [activeIndex, dragY, tuckProgress, isSwapped, dirSV, isAnimating]);

  const triggerHaptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const commitSwipe = useCallback(
    (direction: 'next' | 'prev') => {
      triggerHaptic();
      setSwipeDir('next');
      setActiveIndex((prev) =>
        direction === 'next'
          ? (prev + 1) % count
          : (prev - 1 + count) % count
      );
    },
    [count, triggerHaptic]
  );

  const setScrollLocked = useCallback(
    (locked: boolean) => {
      onSwipeStateChange?.(locked);
    },
    [onSwipeStateChange]
  );

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .enabled(count > 1)
        .activeOffsetY([-8, 8])
        .failOffsetX([-20, 20])
        .onBegin(() => {
          scheduleOnRN(setScrollLocked, true);
        })
        .onUpdate((event) => {
          if (isAnimating.get()) return;
          dragY.set(event.translationY);

          if (event.translationY > 4 && dirSV.get() !== 'prev') {
            dirSV.set('prev');
            scheduleOnRN(setSwipeDir, 'prev');
          } else if (event.translationY < -4 && dirSV.get() !== 'next') {
            dirSV.set('next');
            scheduleOnRN(setSwipeDir, 'next');
          }
        })
        .onEnd((event) => {
          if (isAnimating.get()) return;
          const swipedUp =
            event.translationY < -SWIPE_THRESHOLD ||
            event.velocityY < -VELOCITY_THRESHOLD;
          const swipedDown =
            event.translationY > SWIPE_THRESHOLD ||
            event.velocityY > VELOCITY_THRESHOLD;

          if (swipedUp || swipedDown) {
            const direction: 'next' | 'prev' = swipedUp ? 'next' : 'prev';
            const apexY = swipedUp ? -SWIPE_APEX : SWIPE_APEX;
            isAnimating.set(true);

            // Phase 1: Lift the card out of the deck edge (stays fully visible)
            dragY.set(
              withTiming(
                apexY,
                { duration: 120, easing: Easing.out(Easing.cubic) },
                (liftFinished) => {
                  if (!liftFinished) return;
                  // Swap z-order and tuck the card smoothly behind the deck
                  isSwapped.set(true);
                  tuckProgress.set(
                    withTiming(
                      1,
                      { duration: 200, easing: Easing.out(Easing.cubic) },
                      (tuckFinished) => {
                        if (tuckFinished) {
                          scheduleOnRN(commitSwipe, direction);
                        }
                      }
                    )
                  );
                }
              )
            );
          } else {
            dragY.set(withSpring(0, { damping: 18, stiffness: 220 }));
          }
        })
        .onFinalize(() => {
          scheduleOnRN(setScrollLocked, false);
        }),
    [
      count,
      dragY,
      tuckProgress,
      isSwapped,
      dirSV,
      isAnimating,
      commitSwipe,
      setScrollLocked,
    ]
  );

  const frontAnimatedStyle = useAnimatedStyle(() => {
    const swapped = isSwapped.get();
    const currentDrag = dragY.get();

    if (swapped) {
      const t = tuckProgress.get();
      return {
        zIndex: 1,
        elevation: 1,
        transform: [
          {
            translateY: interpolate(
              t,
              [0, 1],
              [currentDrag, PEEK_OFFSET],
              Extrapolation.CLAMP
            ),
          },
          {
            scale: interpolate(
              t,
              [0, 1],
              [0.96, PEEK_SCALE],
              Extrapolation.CLAMP
            ),
          },
        ],
        opacity: interpolate(
          t,
          [0, 1],
          [1, PEEK_OPACITY],
          Extrapolation.CLAMP
        ),
      };
    }

    const progress = Math.min(Math.abs(currentDrag) / SWIPE_APEX, 1);
    return {
      zIndex: 3,
      elevation: 3,
      transform: [
        { translateY: currentDrag },
        {
          scale: interpolate(progress, [0, 1], [1, 0.96], Extrapolation.CLAMP),
        },
      ],
      opacity: 1,
    };
  });

  const backAnimatedStyle = useAnimatedStyle(() => {
    const swapped = isSwapped.get();

    if (swapped) {
      const t = tuckProgress.get();
      return {
        zIndex: 3,
        elevation: 3,
        transform: [
          {
            translateY: interpolate(t, [0, 1], [4, 0], Extrapolation.CLAMP),
          },
          {
            scale: interpolate(t, [0, 1], [0.99, 1], Extrapolation.CLAMP),
          },
        ],
        opacity: interpolate(t, [0, 1], [0.98, 1], Extrapolation.CLAMP),
      };
    }

    const progress = Math.min(Math.abs(dragY.get()) / SWIPE_APEX, 1);
    return {
      zIndex: 1,
      elevation: 1,
      transform: [
        {
          translateY: interpolate(
            progress,
            [0, 1],
            [PEEK_OFFSET, 4],
            Extrapolation.CLAMP
          ),
        },
        {
          scale: interpolate(
            progress,
            [0, 1],
            [PEEK_SCALE, 0.99],
            Extrapolation.CLAMP
          ),
        },
      ],
      opacity: interpolate(
        progress,
        [0, 1],
        [PEEK_OPACITY, 0.98],
        Extrapolation.CLAMP
      ),
    };
  });

  if (!frontInsight) return null;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            AI insight
          </Text>
          {count > 1 && (
            <View
              style={[
                styles.counterPill,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Text
                style={[styles.counterText, { color: colors.textSecondary }]}
              >
                {(activeIndex % count) + 1}/{count}
              </Text>
            </View>
          )}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="See all insights"
          onPress={() => {
            triggerHaptic();
            router.push('/insights');
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={[styles.seeAllText, { color: colors.textSecondary }]}>
            See all
          </Text>
        </Pressable>
      </View>

      <GestureDetector gesture={panGesture}>
        <View style={styles.stackContainer}>
          {/* Second stacked layer peeking underneath */}
          {count > 1 && backInsight && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.card,
                styles.backCard,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderColor: colors.border,
                  shadowColor: colors.shadow,
                },
                backAnimatedStyle,
              ]}
            >
              <InsightCardContent insight={backInsight} isBackCard />
            </Animated.View>
          )}

          {/* Active front card */}
          <Animated.View
            style={[
              styles.card,
              styles.frontCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
              frontAnimatedStyle,
            ]}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={frontInsight.message}
              onPress={() => {
                triggerHaptic();
                onPressInsight?.(frontInsight);
              }}
              style={({ pressed }) => [
                styles.pressableFill,
                { opacity: pressed ? 0.92 : 1 },
              ]}
            >
              <InsightCardContent insight={frontInsight} />
            </Pressable>
          </Animated.View>
        </View>
      </GestureDetector>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 20,
    gap: 8,
    overflow: 'visible',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: 'font-semibold',
    fontSize: 16,
    letterSpacing: -0.2,
  },
  counterPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  counterText: {
    fontFamily: 'font-medium',
    fontSize: 11.5,
  },
  seeAllText: {
    fontFamily: 'font-medium',
    fontSize: 13.5,
  },
  stackContainer: {
    height: CARD_HEIGHT + PEEK_OFFSET,
    position: 'relative',
    overflow: 'visible',
  },
  card: {
    height: CARD_HEIGHT,
    borderRadius: 22,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
  },
  backCard: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
  },
  frontCard: {
    position: 'relative',
  },
  pressableFill: {
    flex: 1,
  },
  cardInner: {
    flex: 1,
    padding: 16,
    gap: 12,
    justifyContent: 'space-between',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sourceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkleBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceText: {
    fontFamily: 'font-semibold',
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  timeText: {
    fontFamily: 'font-regular',
    fontSize: 12,
  },
  messageText: {
    fontFamily: 'font-regular',
    fontSize: 14,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  actionPillText: {
    fontFamily: 'font-medium',
    fontSize: 12,
  },
  swipeHint: {
    paddingHorizontal: 4,
  },
});

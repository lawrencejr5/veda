import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useRef } from 'react';
import {
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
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

import { GoalCardBody, type GoalRect } from '@/components/goals/GoalCard';
import { type GoalItem } from '@/components/goals/goalsData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type GoalDetailModalProps = {
  goal: GoalItem | null;
  originRect: GoalRect | null;
  onClose: () => void;
  onToggleMilestone: (goalId: string, milestoneId: string) => void;
  onEditGoal?: (goal: GoalItem) => void;
  onDeleteGoal: (goalId: string) => void;
};

export function GoalDetailModal({
  goal,
  originRect,
  onClose,
  onToggleMilestone,
  onEditGoal,
  onDeleteGoal,
}: GoalDetailModalProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();

  const progress = useSharedValue(0);
  const isClosingRef = useRef(false);

  const targetWidth = Math.min(screenWidth - 32, 420);
  const targetHeight = Math.min(screenHeight * 0.68, 500);
  const targetX = (screenWidth - targetWidth) / 2;
  const targetY = (screenHeight - targetHeight) / 2;

  const startX = originRect?.x ?? targetX;
  const startY = originRect?.y ?? targetY + 40;
  const startWidth = originRect?.width ?? targetWidth;
  const startHeight = originRect?.height ?? 144;

  useEffect(() => {
    if (goal) {
      isClosingRef.current = false;
      progress.set(0);
      progress.set(
        withSpring(1, {
          damping: 24,
          stiffness: 240,
          mass: 0.9,
        })
      );
    }
  }, [goal, progress]);

  const haptic = useCallback(() => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }, []);

  const handleClose = useCallback(() => {
    if (isClosingRef.current) return;
    isClosingRef.current = true;
    haptic();
    progress.set(
      withTiming(
        0,
        { duration: 220, easing: Easing.out(Easing.cubic) },
        (finished) => {
          if (finished) {
            scheduleOnRN(onClose);
          }
        }
      )
    );
  }, [haptic, onClose, progress]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.get(), [0, 1], [0, 1], Extrapolation.CLAMP),
  }));

  const cardAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      left: interpolate(p, [0, 1], [startX, targetX]),
      top: interpolate(p, [0, 1], [startY, targetY]),
      width: interpolate(p, [0, 1], [startWidth, targetWidth]),
      height: interpolate(p, [0, 1], [startHeight, targetHeight]),
    };
  });

  const detailsAnimatedStyle = useAnimatedStyle(() => {
    const p = progress.get();
    return {
      opacity: interpolate(p, [0.35, 0.9], [0, 1], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(p, [0.35, 1], [14, 0], Extrapolation.CLAMP),
        },
      ],
    };
  });

  if (!goal) return null;

  const handleDelete = () => {
    haptic();
    Alert.alert('Delete goal?', `Remove "${goal.title}" from your goals?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          onDeleteGoal(goal.id);
          onClose();
        },
      },
    ]);
  };

  return (
    <Modal
      visible={!!goal}
      transparent
      animationType="none"
      statusBarTranslucent
      onRequestClose={handleClose}
    >
      <View style={styles.root}>
        {/* Dimmed overlay behind the centered card */}
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: colors.overlay },
            backdropStyle,
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close goal details"
            style={StyleSheet.absoluteFill}
            onPress={handleClose}
          />
        </Animated.View>

        {/* Card animating smoothly from its list slot to center screen */}
        <Animated.View
          style={[
            styles.expandedCard,
            {
              backgroundColor: colors.surface,
              shadowColor: colors.shadow,
            },
            cardAnimatedStyle,
          ]}
        >
          {/* Identical top card header & live circular progress ring */}
          <GoalCardBody goal={goal} animateRing={false} />

          {/* Details & Sub-goals revealed as the card expands */}
          <Animated.View style={[styles.detailsWrap, detailsAnimatedStyle]}>
            <View
              style={[styles.divider, { backgroundColor: colors.divider }]}
            />

            <ScrollView
              style={styles.scroll}
              contentContainerStyle={styles.scrollContent}
              showsVerticalScrollIndicator={false}
            >
              {!!goal.description && (
                <Text
                  style={[styles.description, { color: colors.textSecondary }]}
                >
                  {goal.description}
                </Text>
              )}

              <View style={styles.milestonesSection}>
                <Text
                  style={[styles.sectionLabel, { color: colors.textMuted }]}
                >
                  Sub-goals
                </Text>

                {goal.milestones.map((milestone) => (
                  <Pressable
                    key={milestone.id}
                    accessibilityRole="button"
                    accessibilityState={{ checked: milestone.done }}
                    onPress={() => {
                      haptic();
                      onToggleMilestone(goal.id, milestone.id);
                    }}
                    style={({ pressed }) => [
                      styles.milestoneRow,
                      {
                        backgroundColor: colors.background,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.checkCircle,
                        {
                          backgroundColor: milestone.done
                            ? colors.secondary
                            : 'transparent',
                          borderColor: milestone.done
                            ? colors.secondary
                            : colors.border,
                        },
                      ]}
                    >
                      {milestone.done && (
                        <Ionicons
                          name="checkmark"
                          size={13}
                          color={colors.onSecondary}
                        />
                      )}
                    </View>
                    <Text
                      style={[
                        styles.milestoneTitle,
                        {
                          color: milestone.done
                            ? colors.textMuted
                            : colors.text,
                          textDecorationLine: milestone.done
                            ? 'line-through'
                            : 'none',
                        },
                      ]}
                    >
                      {milestone.title}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </ScrollView>

            {/* Footer actions */}
            <View
              style={[styles.footer, { borderTopColor: colors.divider }]}
            >
              <View style={styles.footerLeft}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Delete goal"
                  onPress={handleDelete}
                  style={({ pressed }) => [
                    styles.deleteBtn,
                    {
                      backgroundColor: colors.background,
                      opacity: pressed ? 0.78 : 1,
                    },
                  ]}
                >
                  <Ionicons
                    name="trash-outline"
                    size={16}
                    color={colors.error}
                  />
                  <Text style={[styles.deleteText, { color: colors.error }]}>
                    Delete
                  </Text>
                </Pressable>

                {onEditGoal && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Edit goal"
                    onPress={() => {
                      haptic();
                      const currentGoal = goal;
                      onClose();
                      setTimeout(() => {
                        onEditGoal(currentGoal);
                      }, 160);
                    }}
                    style={({ pressed }) => [
                      styles.deleteBtn,
                      {
                        backgroundColor: colors.background,
                        opacity: pressed ? 0.78 : 1,
                      },
                    ]}
                  >
                    <Ionicons
                      name="create-outline"
                      size={16}
                      color={colors.text}
                    />
                    <Text style={[styles.deleteText, { color: colors.text }]}>
                      Edit
                    </Text>
                  </Pressable>
                )}
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={handleClose}
                style={({ pressed }) => [
                  styles.doneBtn,
                  {
                    backgroundColor: colors.accent,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text style={[styles.doneText, { color: colors.onAccent }]}>
                  Done
                </Text>
              </Pressable>
            </View>
          </Animated.View>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  expandedCard: {
    position: 'absolute',
    borderRadius: 28,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 14 },
    shadowOpacity: 1,
    shadowRadius: 28,
    elevation: 16,
  },
  detailsWrap: {
    flex: 1,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginHorizontal: 20,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 16,
  },
  description: {
    fontFamily: 'font-regular',
    fontSize: 14,
    lineHeight: 20,
  },
  milestonesSection: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: 'font-semibold',
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 16,
  },
  checkCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  milestoneTitle: {
    flex: 1,
    fontFamily: 'font-medium',
    fontSize: 14.5,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  footerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 38,
    paddingHorizontal: 14,
    borderRadius: 19,
  },
  deleteText: {
    fontFamily: 'font-semibold',
    fontSize: 13.5,
  },
  doneBtn: {
    height: 38,
    paddingHorizontal: 22,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneText: {
    fontFamily: 'font-semibold',
    fontSize: 14,
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  formatDayHeading,
  type ScheduleCategory,
  type ScheduleItem,
} from '@/components/schedules/scheduleData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type ScheduleTimelineProps = {
  selectedDateKey: string;
  items: ScheduleItem[];
  isLoading?: boolean;
  onToggleComplete: (id: string) => void;
  onPressItem?: (item: ScheduleItem) => void;
  onPressAdd: () => void;
  onAskXelma?: () => void;
};

export function ScheduleTimeline({
  selectedDateKey,
  items,
  isLoading = false,
  onToggleComplete,
  onPressItem,
  onPressAdd,
  onAskXelma,
}: ScheduleTimelineProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const completedCount = items.filter((item) => item.completed).length;
  const firstPendingId = items.find((item) => !item.completed)?.id;

  const getCategoryStyle = (category: ScheduleCategory) => {
    switch (category) {
      case 'Work':
        return {
          bg: colors.secondaryContainer,
          fg: colors.onSecondaryContainer,
        };
      case 'Focus':
        return {
          bg: colors.primaryContainer,
          fg: colors.onPrimaryContainer,
        };
      default:
        return {
          bg: colors.surfaceMuted,
          fg: colors.textSecondary,
        };
    }
  };

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <View style={styles.container}>
      {/* Day Summary Header */}
      <View style={styles.summaryHeader}>
        <View style={styles.summaryTitleGroup}>
          <Text style={[styles.dayHeading, { color: colors.text }]}>
            {formatDayHeading(selectedDateKey)}
          </Text>
          <Text style={[styles.countText, { color: colors.textSecondary }]}>
            {items.length === 0
              ? 'No schedules'
              : `${items.length} ${items.length === 1 ? 'schedule' : 'schedules'}`}
          </Text>
        </View>

        {items.length > 0 && (
          <View
            style={[
              styles.progressPill,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <Text
              style={[styles.progressText, { color: colors.textSecondary }]}
            >
              {completedCount}/{items.length} done
            </Text>
          </View>
        )}
      </View>

      {/* Loading / Empty State / Timeline */}
      {isLoading ? (
        <View style={styles.skeletonList}>
          {[0, 1].map((idx) => (
            <View
              key={idx}
              style={[
                styles.skeletonCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  opacity: idx === 1 ? 0.65 : 1,
                },
              ]}
            >
              <View
                style={[
                  styles.skeletonLine,
                  {
                    width: 58,
                    height: 16,
                    backgroundColor: colors.surfaceMuted,
                  },
                ]}
              />
              <View
                style={[
                  styles.skeletonLine,
                  {
                    width: '78%',
                    height: 16,
                    backgroundColor: colors.surfaceMuted,
                  },
                ]}
              />
            </View>
          ))}
        </View>
      ) : items.length === 0 ? (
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
              styles.emptyIconCircle,
              { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <Ionicons
              name="calendar-clear-outline"
              size={24}
              color={colors.primary}
            />
          </View>
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            Nothing scheduled
          </Text>
          <Text style={[styles.emptySubtitle, { color: colors.textSecondary }]}>
            Ask Xelma to plan your day or add a meeting, routine, or focus block
            yourself.
          </Text>
          <View style={styles.emptyActions}>
            {onAskXelma && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Plan schedule with Xelma"
                onPress={() => {
                  triggerHaptic();
                  onAskXelma();
                }}
                style={({ pressed }) => [
                  styles.emptyAddBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="sparkles-outline"
                  size={15}
                  color={colors.onPrimary}
                />
                <Text style={[styles.emptyAddText, { color: colors.onPrimary }]}>
                  Ask Xelma
                </Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerHaptic();
                onPressAdd();
              }}
              style={({ pressed }) => [
                onAskXelma ? styles.emptySecondaryBtn : styles.emptyAddBtn,
                {
                  backgroundColor: onAskXelma
                    ? colors.background
                    : colors.primary,
                  borderColor: colors.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}
            >
              <Ionicons
                name="add"
                size={16}
                color={onAskXelma ? colors.text : colors.onPrimary}
              />
              <Text
                style={[
                  styles.emptyAddText,
                  { color: onAskXelma ? colors.text : colors.onPrimary },
                ]}
              >
                Add schedule
              </Text>
            </Pressable>
          </View>
        </View>
      ) : (
        <View style={styles.timelineList}>
          {items.map((item, index) => {
            const isLast = index === items.length - 1;
            const isNextUp = item.id === firstPendingId;
            const categoryBadge = getCategoryStyle(item.category);

            return (
              <View key={item.id} style={styles.timelineRow}>
                {/* Left Time Column */}
                <View style={styles.timeCol}>
                  <Text
                    style={[
                      styles.timeText,
                      {
                        color: item.completed
                          ? colors.textMuted
                          : isNextUp
                            ? colors.primary
                            : colors.text,
                      },
                    ]}
                  >
                    {item.time}
                  </Text>
                  <Text style={[styles.durationText, { color: colors.textMuted }]}>
                    {item.duration}
                  </Text>
                </View>

                {/* Center Vertical Track */}
                <View style={styles.trackCol}>
                  <View
                    style={[
                      styles.nodeOuter,
                      {
                        borderColor: item.completed
                          ? colors.secondary
                          : isNextUp
                            ? colors.primary
                            : colors.border,
                        backgroundColor: item.completed
                          ? colors.secondary
                          : isNextUp
                            ? colors.primary
                            : colors.surface,
                      },
                    ]}
                  >
                    {item.completed && (
                      <Ionicons
                        name="checkmark"
                        size={10}
                        color={colors.onSecondary}
                      />
                    )}
                    {!item.completed && isNextUp && (
                      <View
                        style={[
                          styles.nodeInnerDot,
                          { backgroundColor: colors.onPrimary },
                        ]}
                      />
                    )}
                  </View>

                  {!isLast && (
                    <View
                      style={[
                        styles.connectorLine,
                        { backgroundColor: colors.divider },
                      ]}
                    />
                  )}
                </View>

                {/* Right Schedule Card */}
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`${item.title}, ${item.time}`}
                  onPress={() => {
                    triggerHaptic();
                    if (onPressItem) {
                      onPressItem(item);
                    } else {
                      onToggleComplete(item.id);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.card,
                    {
                      backgroundColor: colors.surface,
                      borderColor: isNextUp ? colors.primary : colors.border,
                      shadowColor: colors.shadow,
                      opacity: pressed ? 0.88 : item.completed ? 0.65 : 1,
                    },
                  ]}
                >
                  <View style={styles.cardBody}>
                    <View style={styles.cardTopMeta}>
                      <View
                        style={[
                          styles.categoryPill,
                          { backgroundColor: categoryBadge.bg },
                        ]}
                      >
                        <Text
                          style={[
                            styles.categoryText,
                            { color: categoryBadge.fg },
                          ]}
                        >
                          {item.category}
                        </Text>
                      </View>

                      {item.isPriority && !item.completed && (
                        <View
                          style={[
                            styles.priorityDot,
                            { backgroundColor: colors.primary },
                          ]}
                        />
                      )}
                    </View>

                    <Text
                      style={[
                        styles.cardTitle,
                        {
                          color: colors.text,
                          textDecorationLine: item.completed
                            ? 'line-through'
                            : 'none',
                        },
                      ]}
                    >
                      {item.title}
                    </Text>

                    {!!item.location && (
                      <Text
                        style={[
                          styles.cardLocation,
                          { color: colors.textSecondary },
                        ]}
                        numberOfLines={1}
                      >
                        {item.location}
                      </Text>
                    )}
                  </View>

                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityLabel={
                      item.completed
                        ? `Mark ${item.title} incomplete`
                        : `Mark ${item.title} complete`
                    }
                    accessibilityState={{ checked: item.completed }}
                    hitSlop={10}
                    onPress={(event) => {
                      event.stopPropagation();
                      triggerHaptic();
                      onToggleComplete(item.id);
                    }}
                    style={[
                      styles.checkCircle,
                      {
                        borderColor: item.completed
                          ? colors.secondary
                          : colors.border,
                        backgroundColor: item.completed
                          ? colors.secondary
                          : 'transparent',
                      },
                    ]}
                  >
                    {item.completed && (
                      <Ionicons
                        name="checkmark"
                        size={14}
                        color={colors.onSecondary}
                      />
                    )}
                  </Pressable>
                </Pressable>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    gap: 14,
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  summaryTitleGroup: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
  },
  dayHeading: {
    fontFamily: 'font-bold',
    fontSize: 20,
    letterSpacing: -0.4,
  },
  countText: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
  },
  progressPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  progressText: {
    fontFamily: 'font-medium',
    fontSize: 12,
  },
  timelineList: {
    gap: 2,
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    minHeight: 88,
  },
  timeCol: {
    width: 66,
    paddingTop: 12,
    paddingRight: 8,
    alignItems: 'flex-end',
    gap: 2,
  },
  timeText: {
    fontFamily: 'font-semibold',
    fontSize: 12.5,
  },
  durationText: {
    fontFamily: 'font-regular',
    fontSize: 11.5,
  },
  trackCol: {
    width: 22,
    alignItems: 'center',
  },
  nodeOuter: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
    marginTop: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  nodeInnerDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  connectorLine: {
    width: 2,
    flex: 1,
    marginTop: 4,
    marginBottom: -8,
    borderRadius: 1,
  },
  card: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginLeft: 8,
    marginBottom: 12,
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  cardBody: {
    flex: 1,
    gap: 4,
  },
  cardTopMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  categoryPill: {
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 999,
  },
  categoryText: {
    fontFamily: 'font-medium',
    fontSize: 11,
  },
  priorityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  cardTitle: {
    fontFamily: 'font-semibold',
    fontSize: 15,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
  cardLocation: {
    fontFamily: 'font-regular',
    fontSize: 12.5,
  },
  checkCircle: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyIconCircle: {
    width: 48,
    height: 48,
    borderRadius: 24,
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
    textAlign: 'center',
    lineHeight: 19,
    maxWidth: 260,
  },
  emptyActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 8,
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
  },
  emptySecondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyAddText: {
    fontFamily: 'font-semibold',
    fontSize: 13.5,
  },
  skeletonList: {
    gap: 12,
  },
  skeletonCard: {
    borderRadius: 20,
    borderWidth: 1,
    paddingHorizontal: 16,
    paddingVertical: 16,
    gap: 10,
  },
  skeletonLine: {
    borderRadius: 8,
  },
});

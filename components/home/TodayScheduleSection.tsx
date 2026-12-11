import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from 'convex/react';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  formatDurationMinutes,
  formatMinutesToTime,
  toDateKey,
} from '@/components/schedules/scheduleData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import { api } from '@/convex/_generated/api';

export type ScheduleEvent = {
  id: string;
  summary: string;
  time: string;
  locationOrTag: string;
  isNext?: boolean;
};

type TodayScheduleSectionProps = {
  events?: ScheduleEvent[];
  onPressEvent?: (event: ScheduleEvent) => void;
};

export function TodayScheduleSection({
  events: providedEvents,
  onPressEvent,
}: TodayScheduleSectionProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const todayKey = useMemo(() => toDateKey(new Date()), []);
  const liveTodaySchedules = useQuery(
    api.schedules.listByDate,
    providedEvents === undefined ? { dateKey: todayKey } : 'skip'
  );

  const events = useMemo<ScheduleEvent[]>(() => {
    if (providedEvents !== undefined) return providedEvents;
    const raw = liveTodaySchedules ?? [];
    const pending = raw.filter((item) => !item.completed);
    const list = pending.length > 0 ? pending : raw;

    return list.map((item, index) => {
      const dur = formatDurationMinutes(item.durationMinutes);
      const tagParts = [item.location || item.category, dur].filter(Boolean);
      return {
        id: item._id,
        summary: item.title,
        time: formatMinutesToTime(item.startMinutes),
        locationOrTag:
          index === 0 && !item.completed && item.isPriority
            ? 'Next up · High priority'
            : tagParts.join(' · '),
        isNext: index === 0,
      };
    });
  }, [providedEvents, liveTodaySchedules]);

  const isLoading =
    providedEvents === undefined && liveTodaySchedules === undefined;

  const featuredEvent = events.find((e) => e.isNext) ?? events[0];
  const upcomingEvents = events
    .filter((e) => e.id !== featuredEvent?.id)
    .slice(0, 2);

  const handlePress = (callback?: () => void) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    callback?.();
  };

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Today’s schedule
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="See all schedules"
          onPress={() => handlePress(() => router.push('/schedules'))}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={[styles.seeAllText, { color: colors.textSecondary }]}>
            See all
          </Text>
        </Pressable>
      </View>

      {/* Warm terracotta container card */}
      <View
        style={[
          styles.terracottaContainer,
          { backgroundColor: colors.primaryContainer },
        ]}
      >
        {isLoading ? (
          <View
            style={[
              styles.emptyScheduleCard,
              { backgroundColor: colors.surface },
            ]}
          >
            <Text style={[styles.emptyMeta, { color: colors.textMuted }]}>
              Loading today’s schedule…
            </Text>
          </View>
        ) : !featuredEvent ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open schedules"
            onPress={() => handlePress(() => router.push('/schedules'))}
            style={({ pressed }) => [
              styles.emptyScheduleCard,
              {
                backgroundColor: colors.surface,
                opacity: pressed ? 0.92 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.itemIconCircle,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons
                name="calendar-clear-outline"
                size={16}
                color={colors.primary}
              />
            </View>
            <View style={styles.laterContent}>
              <Text style={[styles.laterTitle, { color: colors.text }]}>
                Your day is open
              </Text>
              <Text
                style={[styles.laterMeta, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                Ask Xelma to plan today or add a block
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={14}
              color={colors.textMuted}
            />
          </Pressable>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => handlePress(() => onPressEvent?.(featuredEvent))}
            style={({ pressed }) => [
              styles.featuredCard,
              {
                backgroundColor: colors.surface,
                opacity: pressed ? 0.92 : 1,
              },
            ]}
          >
            <View style={styles.featuredTopRow}>
              <View
                style={[
                  styles.timePill,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <View
                  style={[styles.liveDot, { backgroundColor: colors.primary }]}
                />
                <Text style={[styles.timePillText, { color: colors.text }]}>
                  {featuredEvent.time} · {featuredEvent.locationOrTag}
                </Text>
              </View>

              <View
                style={[
                  styles.chevronCircle,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Ionicons
                  name="chevron-forward"
                  size={14}
                  color={colors.onPrimary}
                />
              </View>
            </View>

            <Text
              style={[styles.featuredSummary, { color: colors.text }]}
              numberOfLines={2}
            >
              {featuredEvent.summary}
            </Text>
          </Pressable>
        )}

        {upcomingEvents.map((event) => (
          <Pressable
            key={event.id}
            accessibilityRole="button"
            onPress={() => handlePress(() => onPressEvent?.(event))}
            style={({ pressed }) => [
              styles.laterStrip,
              {
                backgroundColor: colors.surface,
                opacity: pressed ? 0.9 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.itemIconCircle,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons name="time-outline" size={15} color={colors.primary} />
            </View>
            <View style={styles.laterContent}>
              <Text
                style={[styles.laterTitle, { color: colors.text }]}
                numberOfLines={1}
              >
                {event.summary}
              </Text>
              <Text
                style={[styles.laterMeta, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {event.time} · {event.locationOrTag}
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={14}
              color={colors.textMuted}
            />
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 20,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: 'font-semibold',
    fontSize: 16,
    letterSpacing: -0.2,
  },
  seeAllText: {
    fontFamily: 'font-medium',
    fontSize: 13.5,
  },
  terracottaContainer: {
    borderRadius: 24,
    padding: 10,
    gap: 8,
  },
  featuredCard: {
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 13,
    gap: 7,
  },
  featuredTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  timePillText: {
    fontFamily: 'font-medium',
    fontSize: 11.5,
  },
  chevronCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredSummary: {
    fontFamily: 'font-semibold',
    fontSize: 15.5,
    lineHeight: 21,
    letterSpacing: -0.2,
  },
  laterStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  itemIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  laterContent: {
    flex: 1,
    gap: 1,
  },
  laterTitle: {
    fontFamily: 'font-medium',
    fontSize: 13.5,
  },
  laterMeta: {
    fontFamily: 'font-regular',
    fontSize: 11.5,
  },
  emptyScheduleCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  emptyMeta: {
    fontFamily: 'font-regular',
    fontSize: 13,
  },
});

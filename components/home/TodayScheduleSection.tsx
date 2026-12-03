import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export type ScheduleEvent = {
  id: string;
  summary: string;
  time: string;
  locationOrTag: string;
  isNext?: boolean;
};

const DEFAULT_SCHEDULE: ScheduleEvent[] = [
  {
    id: '1',
    summary: 'You have a meeting with Nyesom Wike by 7:00 AM',
    time: '7:00 AM',
    locationOrTag: 'Next up · High priority',
    isNext: true,
  },
  {
    id: '2',
    summary: 'Product design sync with the Veda team',
    time: '11:30 AM',
    locationOrTag: 'Google Meet · 45m',
  },
  {
    id: '3',
    summary: 'Evening wrap-up & tomorrow’s plan',
    time: '6:00 PM',
    locationOrTag: 'Personal · 15m',
  },
];

type TodayScheduleSectionProps = {
  events?: ScheduleEvent[];
  onPressEvent?: (event: ScheduleEvent) => void;
};

export function TodayScheduleSection({
  events = DEFAULT_SCHEDULE,
  onPressEvent,
}: TodayScheduleSectionProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const featuredEvent = events.find((e) => e.isNext) ?? events[0];
  const upcomingEvents = events.filter((e) => e.id !== featuredEvent?.id);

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
          onPress={() => handlePress(() => router.push('/(tabs)/schedules'))}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={[styles.seeAllText, { color: colors.textSecondary }]}>
            See all
          </Text>
        </Pressable>
      </View>

      {/* Signature warm terracotta container card inspired by the Veda palette */}
      <View
        style={[
          styles.terracottaContainer,
          { backgroundColor: colors.primaryContainer },
        ]}
      >
        {featuredEvent && (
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
                  {featuredEvent.time}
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
                  size={15}
                  color={colors.onPrimary}
                />
              </View>
            </View>

            <Text style={[styles.featuredSummary, { color: colors.text }]}>
              {featuredEvent.summary}
            </Text>
            <Text
              style={[styles.featuredMeta, { color: colors.textSecondary }]}
            >
              {featuredEvent.locationOrTag}
            </Text>
          </Pressable>
        )}

        {upcomingEvents.map((event) => (
          <Pressable
            key={event.id}
            accessibilityRole="button"
            onPress={() => handlePress(() => onPressEvent?.(event))}
            style={({ pressed }) => [
              styles.itemPillCard,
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
              <Ionicons
                name="time-outline"
                size={18}
                color={colors.primary}
              />
            </View>

            <View style={styles.itemContent}>
              <Text
                style={[styles.itemTitle, { color: colors.text }]}
                numberOfLines={1}
              >
                {event.summary}
              </Text>
              <Text
                style={[styles.itemMeta, { color: colors.textSecondary }]}
                numberOfLines={1}
              >
                {event.time} · {event.locationOrTag}
              </Text>
            </View>

            <View
              style={[
                styles.smallChevron,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons
                name="chevron-forward"
                size={14}
                color={colors.textSecondary}
              />
            </View>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 20,
    gap: 12,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: 'font-semibold',
    fontSize: 17,
    letterSpacing: -0.2,
  },
  seeAllText: {
    fontFamily: 'font-medium',
    fontSize: 13.5,
  },
  terracottaContainer: {
    borderRadius: 26,
    padding: 12,
    gap: 10,
  },
  featuredCard: {
    borderRadius: 20,
    padding: 16,
    gap: 8,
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
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  timePillText: {
    fontFamily: 'font-semibold',
    fontSize: 12.5,
  },
  chevronCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredSummary: {
    fontFamily: 'font-semibold',
    fontSize: 16.5,
    lineHeight: 23,
    letterSpacing: -0.2,
    marginTop: 2,
  },
  featuredMeta: {
    fontFamily: 'font-regular',
    fontSize: 13,
  },
  itemPillCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  itemIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemContent: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    fontFamily: 'font-medium',
    fontSize: 14.5,
  },
  itemMeta: {
    fontFamily: 'font-regular',
    fontSize: 12.5,
  },
  smallChevron: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

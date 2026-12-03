import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
  LayoutAnimation,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  UIManager,
  View,
} from 'react-native';

import {
  addDays,
  addMonths,
  formatMonthYear,
  fromDateKey,
  getMonthGridDays,
  getWeekDays,
  toDateKey,
  WEEKDAY_LABELS,
} from '@/components/schedules/scheduleData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type ExpandableCalendarProps = {
  selectedDateKey: string;
  onSelectDateKey: (dateKey: string) => void;
  eventCountsByDate: Record<string, number>;
};

export function ExpandableCalendar({
  selectedDateKey,
  onSelectDateKey,
  eventCountsByDate,
}: ExpandableCalendarProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [isExpanded, setIsExpanded] = useState(false);
  const [anchorDate, setAnchorDate] = useState<Date>(() =>
    fromDateKey(selectedDateKey)
  );

  const todayKey = toDateKey(new Date());
  const isTodaySelected = selectedDateKey === todayKey;

  const triggerLightHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleToggleExpand = () => {
    triggerLightHaptic();
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setIsExpanded((prev) => !prev);
  };

  const handleNavigatePeriod = (direction: -1 | 1) => {
    triggerLightHaptic();
    if (isExpanded) {
      setAnchorDate((prev) => addMonths(prev, direction));
    } else {
      const nextWeekAnchor = addDays(anchorDate, direction * 7);
      setAnchorDate(nextWeekAnchor);
      onSelectDateKey(toDateKey(nextWeekAnchor));
    }
  };

  const handleJumpToday = () => {
    triggerLightHaptic();
    const now = new Date();
    setAnchorDate(now);
    onSelectDateKey(toDateKey(now));
  };

  const handleSelectDay = (date: Date) => {
    triggerLightHaptic();
    const key = toDateKey(date);
    setAnchorDate(date);
    onSelectDateKey(key);
  };

  const weekDays = getWeekDays(anchorDate);
  const monthDays = getMonthGridDays(anchorDate);

  const renderDayCell = (
    date: Date,
    inCurrentMonth = true,
    cellKey?: string
  ) => {
    const key = toDateKey(date);
    const isSelected = key === selectedDateKey;
    const isToday = key === todayKey;
    const eventCount = eventCountsByDate[key] ?? 0;

    return (
      <Pressable
        key={cellKey ?? key}
        accessibilityRole="button"
        accessibilityLabel={date.toDateString()}
        accessibilityState={{ selected: isSelected }}
        onPress={() => handleSelectDay(date)}
        style={({ pressed }) => [
          styles.dayCell,
          { opacity: pressed ? 0.72 : inCurrentMonth ? 1 : 0.35 },
        ]}
      >
        <View
          style={[
            styles.dayCircle,
            isSelected && { backgroundColor: colors.primary },
            !isSelected &&
              isToday && {
                borderWidth: 1.5,
                borderColor: colors.primary,
                backgroundColor: colors.surfaceElevated,
              },
          ]}
        >
          <Text
            style={[
              styles.dayNumber,
              {
                color: isSelected
                  ? colors.onPrimary
                  : isToday
                    ? colors.primary
                    : colors.text,
                fontFamily:
                  isSelected || isToday ? 'font-bold' : 'font-medium',
              },
            ]}
          >
            {date.getDate()}
          </Text>
        </View>

        <View style={styles.dotRow}>
          {eventCount > 0 && (
            <View
              style={[
                styles.eventDot,
                {
                  backgroundColor: isSelected
                    ? colors.primary
                    : colors.secondary,
                },
              ]}
            />
          )}
        </View>
      </Pressable>
    );
  };

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          shadowColor: colors.shadow,
        },
      ]}
    >
      {/* Month Header & Controls */}
      <View style={styles.topBar}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            isExpanded ? 'Collapse to week view' : 'Expand to month view'
          }
          onPress={handleToggleExpand}
          style={({ pressed }) => [
            styles.monthToggle,
            { opacity: pressed ? 0.7 : 1 },
          ]}
        >
          <Text style={[styles.monthLabel, { color: colors.text }]}>
            {formatMonthYear(anchorDate)}
          </Text>
          <Ionicons
            name={isExpanded ? 'chevron-up' : 'chevron-down'}
            size={16}
            color={colors.textSecondary}
          />
        </Pressable>

        <View style={styles.controlsRight}>
          {!isTodaySelected && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Jump to today"
              onPress={handleJumpToday}
              style={({ pressed }) => [
                styles.todayButton,
                {
                  backgroundColor: colors.secondaryContainer,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.todayButtonText,
                  { color: colors.onSecondaryContainer },
                ]}
              >
                Today
              </Text>
            </Pressable>
          )}

          <View style={styles.arrowGroup}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isExpanded ? 'Previous month' : 'Previous week'}
              onPress={() => handleNavigatePeriod(-1)}
              style={({ pressed }) => [
                styles.arrowBtn,
                {
                  backgroundColor: colors.surfaceMuted,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons
                name="chevron-back"
                size={15}
                color={colors.textSecondary}
              />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={isExpanded ? 'Next month' : 'Next week'}
              onPress={() => handleNavigatePeriod(1)}
              style={({ pressed }) => [
                styles.arrowBtn,
                {
                  backgroundColor: colors.surfaceMuted,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <Ionicons
                name="chevron-forward"
                size={15}
                color={colors.textSecondary}
              />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Weekday Labels */}
      <View style={styles.weekdayRow}>
        {WEEKDAY_LABELS.map((label) => (
          <Text
            key={label}
            style={[styles.weekdayText, { color: colors.textMuted }]}
          >
            {label}
          </Text>
        ))}
      </View>

      {/* Week Strip or Expanded Month Grid */}
      {isExpanded ? (
        <View style={styles.monthGrid}>
          {monthDays.map(({ date, inCurrentMonth }) =>
            renderDayCell(date, inCurrentMonth)
          )}
        </View>
      ) : (
        <View style={styles.weekRow}>
          {weekDays.map((date) => renderDayCell(date, true))}
        </View>
      )}

      {/* Subtle Bottom Grab Handle */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          isExpanded ? 'Collapse calendar' : 'Expand calendar'
        }
        onPress={handleToggleExpand}
        style={styles.handleHitArea}
      >
        <View style={[styles.grabHandle, { backgroundColor: colors.border }]} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    paddingTop: 14,
    paddingBottom: 6,
    paddingHorizontal: 12,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 2,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
    marginBottom: 12,
  },
  monthToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  monthLabel: {
    fontFamily: 'font-bold',
    fontSize: 17,
    letterSpacing: -0.3,
  },
  controlsRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  todayButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  todayButtonText: {
    fontFamily: 'font-semibold',
    fontSize: 12,
  },
  arrowGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  arrowBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekdayRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  weekdayText: {
    flex: 1,
    textAlign: 'center',
    fontFamily: 'font-medium',
    fontSize: 11.5,
  },
  weekRow: {
    flexDirection: 'row',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    alignItems: 'center',
    paddingVertical: 3,
  },
  dayCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayNumber: {
    fontSize: 14,
  },
  dotRow: {
    height: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  eventDot: {
    width: 4.5,
    height: 4.5,
    borderRadius: 2.25,
  },
  handleHitArea: {
    alignItems: 'center',
    paddingTop: 6,
    paddingBottom: 2,
  },
  grabHandle: {
    width: 32,
    height: 3.5,
    borderRadius: 2,
  },
});

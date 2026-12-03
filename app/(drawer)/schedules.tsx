import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { HomeHeader } from '@/components/home/HomeHeader';
import { AddScheduleModal } from '@/components/schedules/AddScheduleModal';
import { ExpandableCalendar } from '@/components/schedules/ExpandableCalendar';
import {
  createInitialSchedules,
  parseTimeToMinutes,
  type ScheduleItem,
  toDateKey,
} from '@/components/schedules/scheduleData';
import { ScheduleTimeline } from '@/components/schedules/ScheduleTimeline';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function SchedulesScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();

  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    toDateKey(new Date())
  );
  const [schedules, setSchedules] = useState<ScheduleItem[]>(() =>
    createInitialSchedules()
  );
  const [isAddModalVisible, setIsAddModalVisible] = useState(false);

  const eventCountsByDate = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of schedules) {
      counts[item.dateKey] = (counts[item.dateKey] ?? 0) + 1;
    }
    return counts;
  }, [schedules]);

  const selectedDaySchedules = useMemo(() => {
    return schedules
      .filter((item) => item.dateKey === selectedDateKey)
      .sort((a, b) => parseTimeToMinutes(a.time) - parseTimeToMinutes(b.time));
  }, [schedules, selectedDateKey]);

  const handleToggleComplete = (id: string) => {
    setSchedules((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, completed: !item.completed } : item
      )
    );
  };

  const handleAddSchedule = (
    newItem: Omit<ScheduleItem, 'id' | 'completed'>
  ) => {
    const created: ScheduleItem = {
      ...newItem,
      id: `sched-${Date.now()}`,
      completed: false,
    };
    setSchedules((prev) => [...prev, created]);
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
        title="Schedules"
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
        <ExpandableCalendar
          selectedDateKey={selectedDateKey}
          onSelectDateKey={setSelectedDateKey}
          eventCountsByDate={eventCountsByDate}
        />

        <ScheduleTimeline
          selectedDateKey={selectedDateKey}
          items={selectedDaySchedules}
          onToggleComplete={handleToggleComplete}
          onPressAdd={handleOpenAddModal}
        />
      </ScrollView>

      {/* Floating Add Button */}
      <View
        pointerEvents="box-none"
        style={[styles.fabWrap, { bottom: insets.bottom + 20 }]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add new schedule"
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

      <AddScheduleModal
        visible={isAddModalVisible}
        selectedDateKey={selectedDateKey}
        onClose={() => setIsAddModalVisible(false)}
        onAdd={handleAddSchedule}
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
    gap: 20,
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

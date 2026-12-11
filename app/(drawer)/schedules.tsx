import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { HomeHeader } from "@/components/home/HomeHeader";
import { ExpandableCalendar } from "@/components/schedules/ExpandableCalendar";
import {
  mapConvexScheduleToItem,
  parseTimeToMinutes,
  toDateKey,
  type ScheduleItem,
} from "@/components/schedules/scheduleData";
import {
  ScheduleEditorSheet,
  type ScheduleEditorSheetRef,
} from "@/components/schedules/ScheduleEditorSheet";
import { ScheduleTimeline } from "@/components/schedules/ScheduleTimeline";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

export default function SchedulesScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();
  const scheduleEditorRef = useRef<ScheduleEditorSheetRef>(null);

  const params = useLocalSearchParams<{ dateKey?: string }>();
  const [selectedDateKey, setSelectedDateKey] = useState<string>(() =>
    typeof params.dateKey === "string" && /^\d{4}-\d{2}-\d{2}$/.test(params.dateKey)
      ? params.dateKey
      : toDateKey(new Date())
  );

  // When navigating from the chat "Schedule updated" pill with a specific dateKey,
  // focus the calendar directly on that day.
  useEffect(() => {
    const incoming = params.dateKey;
    if (typeof incoming === "string" && /^\d{4}-\d{2}-\d{2}$/.test(incoming)) {
      const timer = setTimeout(() => {
        setSelectedDateKey(incoming);
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [params.dateKey]);

  const rawSchedules = useQuery(api.schedules.list);
  const toggleCompleteMutation = useMutation(
    api.schedules.toggleComplete
  ).withOptimisticUpdate((localStore, args) => {
    const current = localStore.getQuery(api.schedules.list, {});
    if (!current) return;
    localStore.setQuery(
      api.schedules.list,
      {},
      current.map((s) =>
        s._id === args.scheduleId ? { ...s, completed: !s.completed } : s
      )
    );
  });

  const schedules = useMemo<ScheduleItem[]>(
    () => (rawSchedules ?? []).map(mapConvexScheduleToItem),
    [rawSchedules]
  );

  const isLoading = rawSchedules === undefined;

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
      .sort(
        (a, b) =>
          (a.startMinutes ?? parseTimeToMinutes(a.time)) -
          (b.startMinutes ?? parseTimeToMinutes(b.time))
      );
  }, [schedules, selectedDateKey]);

  const hapticLight = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleToggleComplete = (id: string) => {
    void toggleCompleteMutation({
      scheduleId: id as Id<"schedules">,
    }).catch(() => {
      Alert.alert(
        "Update failed",
        "Could not update that schedule right now. Please try again."
      );
    });
  };

  const handleOpenCreateSheet = () => {
    hapticLight();
    scheduleEditorRef.current?.present({ dateKey: selectedDateKey });
  };

  const handleOpenEditSheet = (item: ScheduleItem) => {
    scheduleEditorRef.current?.present({ dateKey: item.dateKey, item });
  };

  const handleAskXelma = () => {
    router.navigate({ pathname: "/(drawer)", params: { sessionId: "" } });
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <HomeHeader
        title="Schedules"
        showBrandDot={false}
        onPressNotifications={() =>
          Alert.alert("Notifications", "You have no new notifications.")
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
          isLoading={isLoading}
          onToggleComplete={handleToggleComplete}
          onPressItem={handleOpenEditSheet}
          onPressAdd={handleOpenCreateSheet}
          onAskXelma={handleAskXelma}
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
          onPress={handleOpenCreateSheet}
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

      <ScheduleEditorSheet ref={scheduleEditorRef} />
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
    position: "absolute",
    right: 20,
  },
  fab: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 14,
    elevation: 6,
  },
});

import Ionicons from "@expo/vector-icons/Ionicons";
import {
  BottomSheetBackdrop,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetTextInput,
  type BottomSheetBackdropProps,
} from "@gorhom/bottom-sheet";
import DateTimePicker, {
  type DateTimePickerEvent,
} from "@react-native-community/datetimepicker";
import { useMutation } from "convex/react";
import * as Haptics from "expo-haptics";
import {
  forwardRef,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Alert,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  formatDayHeading,
  formatTimeFromDate,
  fromDateKey,
  parseTimeToMinutes,
  toDateKey,
  type ScheduleCategory,
  type ScheduleItem,
} from "@/components/schedules/scheduleData";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

const CATEGORIES: ScheduleCategory[] = ["Work", "Focus", "Personal"];
const DURATION_OPTIONS = [
  { label: "15m", minutes: 15 },
  { label: "30m", minutes: 30 },
  { label: "45m", minutes: 45 },
  { label: "1h", minutes: 60 },
  { label: "2h", minutes: 120 },
] as const;

export type ScheduleEditorPresentArgs = {
  dateKey: string;
  item?: ScheduleItem;
};

export type ScheduleEditorSheetRef = {
  present: (args: ScheduleEditorPresentArgs) => void;
  dismiss: () => void;
};

function dateFromMinutes(minutes: number): Date {
  const d = new Date();
  d.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
  return d;
}

export const ScheduleEditorSheet = forwardRef<ScheduleEditorSheetRef>(
  function ScheduleEditorSheet(_props, ref) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme];
    const insets = useSafeAreaInsets();
    const bottomSheetRef = useRef<BottomSheetModal>(null);
    const snapPoints = useMemo(() => ["78%", "90%"], []);

    const createSchedule = useMutation(api.schedules.create);
    const updateSchedule = useMutation(api.schedules.update);
    const removeSchedule = useMutation(api.schedules.remove);

    const [editingId, setEditingId] = useState<Id<"schedules"> | null>(null);
    const [dateKey, setDateKey] = useState<string>(() => toDateKey(new Date()));
    const [title, setTitle] = useState("");
    const [location, setLocation] = useState("");
    const [category, setCategory] = useState<ScheduleCategory>("Work");
    const [durationMinutes, setDurationMinutes] = useState(30);
    const [isPriority, setIsPriority] = useState(false);
    const [timeDate, setTimeDate] = useState<Date>(() => dateFromMinutes(540));
    const [showAndroidTimePicker, setShowAndroidTimePicker] = useState(false);
    const [showAndroidDatePicker, setShowAndroidDatePicker] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useImperativeHandle(
      ref,
      () => ({
        present: ({ dateKey: targetDateKey, item }) => {
          Keyboard.dismiss();
          if (item) {
            setEditingId(item.id as Id<"schedules">);
            setDateKey(item.dateKey);
            setTitle(item.title);
            setLocation(item.location ?? "");
            setCategory(item.category);
            setDurationMinutes(item.durationMinutes ?? 30);
            setIsPriority(item.isPriority ?? false);
            const mins = item.startMinutes ?? parseTimeToMinutes(item.time);
            setTimeDate(dateFromMinutes(mins));
          } else {
            setEditingId(null);
            setDateKey(targetDateKey);
            setTitle("");
            setLocation("");
            setCategory("Work");
            setDurationMinutes(30);
            setIsPriority(false);
            setTimeDate(dateFromMinutes(540));
          }
          setShowAndroidTimePicker(false);
          setShowAndroidDatePicker(false);
          setIsSaving(false);
          bottomSheetRef.current?.present();
        },
        dismiss: () => {
          bottomSheetRef.current?.dismiss();
        },
      }),
      []
    );

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop
          {...props}
          appearsOnIndex={0}
          disappearsOnIndex={-1}
          opacity={0.45}
          pressBehavior="close"
        />
      ),
      []
    );

    const hapticLight = () => {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      }
    };

    const handleTimeChange = (
      _event: DateTimePickerEvent,
      selected?: Date
    ) => {
      if (Platform.OS === "android") {
        setShowAndroidTimePicker(false);
      }
      if (selected) {
        setTimeDate(selected);
      }
    };

    const handleDateChange = (
      _event: DateTimePickerEvent,
      selected?: Date
    ) => {
      if (Platform.OS === "android") {
        setShowAndroidDatePicker(false);
      }
      if (selected) {
        setDateKey(toDateKey(selected));
      }
    };

    const handleSubmit = async () => {
      const trimmed = title.trim();
      if (!trimmed || isSaving) return;

      const startMinutes = timeDate.getHours() * 60 + timeDate.getMinutes();

      setIsSaving(true);
      try {
        if (editingId) {
          await updateSchedule({
            scheduleId: editingId,
            title: trimmed,
            dateKey,
            startMinutes,
            durationMinutes,
            category,
            isPriority,
            location: location.trim(),
          });
        } else {
          await createSchedule({
            title: trimmed,
            dateKey,
            startMinutes,
            durationMinutes,
            category,
            isPriority,
            location: location.trim() || undefined,
          });
        }

        if (Platform.OS !== "web") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        }
        bottomSheetRef.current?.dismiss();
      } catch (err) {
        const detail =
          err instanceof Error
            ? err.message
            : "Could not save schedule. Please try again.";
        Alert.alert("Save failed", detail);
      } finally {
        setIsSaving(false);
      }
    };

    const handleDelete = () => {
      if (!editingId) return;
      hapticLight();
      Alert.alert(
        "Delete schedule?",
        `Remove "${title.trim() || "this item"}" from your schedule?`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Delete",
            style: "destructive",
            onPress: () => {
              const targetId = editingId;
              bottomSheetRef.current?.dismiss();
              void removeSchedule({ scheduleId: targetId }).catch(() => {
                Alert.alert("Delete failed", "Please try again.");
              });
            },
          },
        ]
      );
    };

    const canSubmit = title.trim().length > 0 && !isSaving;

    return (
      <BottomSheetModal
        ref={bottomSheetRef}
        index={0}
        snapPoints={snapPoints}
        enablePanDownToClose
        enableDynamicSizing={false}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        backdropComponent={renderBackdrop}
        backgroundStyle={{
          backgroundColor: colors.surface,
          borderTopLeftRadius: 28,
          borderTopRightRadius: 28,
          borderWidth: 1,
          borderColor: colors.border,
        }}
        handleIndicatorStyle={{
          backgroundColor: colors.border,
          width: 38,
        }}
      >
        <View style={styles.sheetContainer}>
          <View style={styles.sheetHeader}>
            <View>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                {editingId ? "Edit schedule" : "New schedule"}
              </Text>
              <Text
                style={[styles.sheetSubtitle, { color: colors.textSecondary }]}
              >
                {formatDayHeading(dateKey)}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close schedule editor"
              onPress={() => {
                hapticLight();
                bottomSheetRef.current?.dismiss();
              }}
              style={[
                styles.closeButton,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <BottomSheetScrollView
            style={styles.scrollView}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formBody}
          >
            {/* Title */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Title
              </Text>
              <BottomSheetTextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Review sprint deliverables"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            {/* Date & Time Row */}
            <View style={styles.dateTimeRow}>
              <View style={styles.fieldGroup}>
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
                >
                  Date
                </Text>
                {Platform.OS === "ios" ? (
                  <View
                    style={[
                      styles.iosPickerWrap,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <DateTimePicker
                      value={fromDateKey(dateKey)}
                      mode="date"
                      display="compact"
                      themeVariant={colorScheme}
                      onChange={handleDateChange}
                    />
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (Platform.OS === "android") {
                        setShowAndroidDatePicker(true);
                      }
                    }}
                    style={[
                      styles.pickerButton,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={15}
                      color={colors.primary}
                    />
                    <Text style={[styles.pickerValue, { color: colors.text }]}>
                      {formatDayHeading(dateKey)}
                    </Text>
                  </Pressable>
                )}
              </View>

              <View style={styles.fieldGroup}>
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
                >
                  Time
                </Text>
                {Platform.OS === "ios" ? (
                  <View
                    style={[
                      styles.iosPickerWrap,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <DateTimePicker
                      value={timeDate}
                      mode="time"
                      display="compact"
                      themeVariant={colorScheme}
                      onChange={handleTimeChange}
                    />
                  </View>
                ) : (
                  <Pressable
                    accessibilityRole="button"
                    onPress={() => {
                      if (Platform.OS === "android") {
                        setShowAndroidTimePicker(true);
                      } else {
                        setTimeDate(
                          (prev) => new Date(prev.getTime() + 30 * 60 * 1000)
                        );
                      }
                    }}
                    style={[
                      styles.pickerButton,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="time-outline"
                      size={15}
                      color={colors.primary}
                    />
                    <Text style={[styles.pickerValue, { color: colors.text }]}>
                      {formatTimeFromDate(timeDate)}
                    </Text>
                  </Pressable>
                )}
              </View>
            </View>

            {Platform.OS === "android" && showAndroidDatePicker && (
              <DateTimePicker
                value={fromDateKey(dateKey)}
                mode="date"
                display="default"
                onChange={handleDateChange}
              />
            )}

            {Platform.OS === "android" && showAndroidTimePicker && (
              <DateTimePicker
                value={timeDate}
                mode="time"
                display="default"
                onChange={handleTimeChange}
              />
            )}

            {/* Duration */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Duration
              </Text>
              <View style={styles.chipRow}>
                {DURATION_OPTIONS.map((opt) => {
                  const active = opt.minutes === durationMinutes;
                  return (
                    <Pressable
                      key={opt.label}
                      accessibilityRole="button"
                      onPress={() => {
                        hapticLight();
                        setDurationMinutes(opt.minutes);
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? colors.primary
                            : colors.background,
                          borderColor: active ? colors.primary : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: active
                              ? colors.onPrimary
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Category & Priority */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Category
              </Text>
              <View style={styles.chipRow}>
                {CATEGORIES.map((cat) => {
                  const active = cat === category;
                  return (
                    <Pressable
                      key={cat}
                      accessibilityRole="button"
                      onPress={() => {
                        hapticLight();
                        setCategory(cat);
                      }}
                      style={[
                        styles.chip,
                        {
                          backgroundColor: active
                            ? colors.secondary
                            : colors.background,
                          borderColor: active
                            ? colors.secondary
                            : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: active
                              ? colors.onSecondary
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}

                <Pressable
                  accessibilityRole="switch"
                  accessibilityState={{ checked: isPriority }}
                  onPress={() => {
                    hapticLight();
                    setIsPriority((prev) => !prev);
                  }}
                  style={[
                    styles.priorityChip,
                    {
                      backgroundColor: isPriority
                        ? colors.primaryContainer
                        : colors.background,
                      borderColor: isPriority ? colors.primary : colors.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={isPriority ? "flag" : "flag-outline"}
                    size={13}
                    color={
                      isPriority ? colors.onPrimaryContainer : colors.textMuted
                    }
                  />
                  <Text
                    style={[
                      styles.chipText,
                      {
                        color: isPriority
                          ? colors.onPrimaryContainer
                          : colors.textSecondary,
                      },
                    ]}
                  >
                    Priority
                  </Text>
                </Pressable>
              </View>
            </View>

            {/* Location or note */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Location or note (optional)
              </Text>
              <BottomSheetTextInput
                value={location}
                onChangeText={setLocation}
                placeholder="e.g. Google Meet, Room 4B"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>
          </BottomSheetScrollView>

          <View
            style={[
              styles.footer,
              {
                borderTopColor: colors.divider,
                paddingBottom: Math.max(insets.bottom, 16) + 4,
              },
            ]}
          >
            {editingId && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Delete schedule"
                onPress={handleDelete}
                style={({ pressed }) => [
                  styles.deleteBtn,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    opacity: pressed ? 0.78 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="trash-outline"
                  size={18}
                  color={colors.error}
                />
              </Pressable>
            )}

            <Pressable
              accessibilityRole="button"
              disabled={!canSubmit}
              onPress={() => void handleSubmit()}
              style={({ pressed }) => [
                styles.submitBtn,
                {
                  backgroundColor: canSubmit
                    ? colors.primary
                    : colors.surfaceMuted,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Text
                style={[
                  styles.submitBtnText,
                  { color: canSubmit ? colors.onPrimary : colors.textMuted },
                ]}
              >
                {isSaving
                  ? "Saving…"
                  : editingId
                    ? "Save changes"
                    : "Add to schedule"}
              </Text>
            </Pressable>
          </View>
        </View>
      </BottomSheetModal>
    );
  }
);

const styles = StyleSheet.create({
  sheetContainer: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 14,
  },
  sheetTitle: {
    fontFamily: "font-bold",
    fontSize: 19,
    letterSpacing: -0.3,
  },
  sheetSubtitle: {
    fontFamily: "font-regular",
    fontSize: 13,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  formBody: {
    paddingHorizontal: 20,
    paddingBottom: 20,
    gap: 15,
  },
  fieldGroup: {
    gap: 6,
  },
  fieldLabel: {
    fontFamily: "font-medium",
    fontSize: 12.5,
  },
  input: {
    fontFamily: "font-regular",
    fontSize: 15,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  dateTimeRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  iosPickerWrap: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  pickerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 13,
    paddingVertical: 10,
  },
  pickerValue: {
    fontFamily: "font-semibold",
    fontSize: 14,
  },
  chipRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  priorityChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: "font-medium",
    fontSize: 13,
  },
  footer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  deleteBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtn: {
    flex: 1,
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  submitBtnText: {
    fontFamily: "font-semibold",
    fontSize: 15.5,
  },
});

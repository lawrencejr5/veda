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
  GOAL_CATEGORIES,
  type GoalCategory,
  type GoalItem,
} from "@/components/goals/goalsData";
import {
  addDays,
  fromDateKey,
  toDateKey,
} from "@/components/schedules/scheduleData";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

const TIMELINE_PRESETS = [
  { label: "1 week", days: 7 },
  { label: "2 weeks", days: 14 },
  { label: "1 month", days: 30 },
  { label: "3 months", days: 90 },
] as const;

type EditableStep = {
  localKey: string;
  id?: Id<"subgoals">;
  title: string;
  done: boolean;
};

export type GoalEditorSheetRef = {
  present: (goal?: GoalItem) => void;
  dismiss: () => void;
};

export const GoalEditorSheet = forwardRef<GoalEditorSheetRef>(
  function GoalEditorSheet(_props, ref) {
    const colorScheme = useColorScheme();
    const colors = Colors[colorScheme];
    const insets = useSafeAreaInsets();
    const bottomSheetRef = useRef<BottomSheetModal>(null);
    const snapPoints = useMemo(() => ["82%", "92%"], []);

    const createGoal = useMutation(api.goals.create);
    const updateGoal = useMutation(api.goals.update);

    const [editingGoalId, setEditingGoalId] = useState<Id<"goals"> | null>(
      null
    );
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState<GoalCategory>("Personal");
    const [targetDate, setTargetDate] = useState<Date>(() =>
      addDays(new Date(), 14)
    );
    const [steps, setSteps] = useState<EditableStep[]>([]);
    const [newStepText, setNewStepText] = useState("");
    const [showAndroidPicker, setShowAndroidPicker] = useState(false);
    const [isSaving, setIsSaving] = useState(false);

    useImperativeHandle(
      ref,
      () => ({
        present: (goal?: GoalItem) => {
          Keyboard.dismiss();
          if (goal) {
            setEditingGoalId(goal.id as Id<"goals">);
            setTitle(goal.title);
            setDescription(goal.description);
            setCategory(goal.category);
            setTargetDate(fromDateKey(goal.targetDateKey));
            setSteps(
              goal.milestones.map((m, idx) => ({
                localKey: m.id || `step-${idx}`,
                id: m.id as Id<"subgoals">,
                title: m.title,
                done: m.done,
              }))
            );
          } else {
            setEditingGoalId(null);
            setTitle("");
            setDescription("");
            setCategory("Personal");
            setTargetDate(addDays(new Date(), 14));
            setSteps([]);
          }
          setNewStepText("");
          setShowAndroidPicker(false);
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

    const handleDateChange = (_event: DateTimePickerEvent, selected?: Date) => {
      if (Platform.OS === "android") {
        setShowAndroidPicker(false);
      }
      if (selected) {
        setTargetDate(selected);
      }
    };

    const handleAddStep = () => {
      const trimmed = newStepText.trim();
      if (!trimmed) return;
      hapticLight();
      setSteps((prev) => [
        ...prev,
        {
          localKey: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: trimmed,
          done: false,
        },
      ]);
      setNewStepText("");
    };

    const handleToggleStep = (localKey: string) => {
      hapticLight();
      setSteps((prev) =>
        prev.map((s) => (s.localKey === localKey ? { ...s, done: !s.done } : s))
      );
    };

    const handleChangeStepTitle = (localKey: string, nextTitle: string) => {
      setSteps((prev) =>
        prev.map((s) =>
          s.localKey === localKey ? { ...s, title: nextTitle } : s
        )
      );
    };

    const handleRemoveStep = (localKey: string) => {
      hapticLight();
      setSteps((prev) => prev.filter((s) => s.localKey !== localKey));
    };

    const handleSubmit = async () => {
      const trimmedTitle = title.trim();
      if (!trimmedTitle || isSaving) return;

      const pendingNew = newStepText.trim();
      const combinedSteps = pendingNew
        ? [
            ...steps,
            {
              localKey: `inline-${Date.now()}`,
              title: pendingNew,
              done: false,
            },
          ]
        : steps;

      const cleanedSubgoals = combinedSteps
        .map((s) => ({
          id: s.id,
          title: s.title.trim(),
          done: s.done,
        }))
        .filter((s) => s.title.length > 0);

      setIsSaving(true);
      try {
        if (editingGoalId) {
          await updateGoal({
            goalId: editingGoalId,
            title: trimmedTitle,
            description: description.trim(),
            category,
            targetDateKey: toDateKey(targetDate),
            subgoals: cleanedSubgoals,
          });
        } else {
          await createGoal({
            title: trimmedTitle,
            description: description.trim() || undefined,
            category,
            targetDateKey: toDateKey(targetDate),
            subgoals:
              cleanedSubgoals.length > 0 ? cleanedSubgoals : undefined,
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
            : "Could not save goal. Please try again.";
        Alert.alert("Save failed", detail);
      } finally {
        setIsSaving(false);
      }
    };

    const canSubmit = title.trim().length > 0 && !isSaving;
    const formattedTarget = targetDate.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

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
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              {editingGoalId ? "Edit goal" : "New goal"}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close goal editor"
              onPress={() => {
                hapticLight();
                bottomSheetRef.current?.dismiss();
              }}
              style={[
                styles.closeBtn,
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
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Goal
              </Text>
              <BottomSheetTextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Run 40 km this month"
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

            {/* Description */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Why it matters (optional)
              </Text>
              <BottomSheetTextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Short note on the outcome"
                placeholderTextColor={colors.textMuted}
                multiline
                style={[
                  styles.input,
                  styles.multilineInput,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
              />
            </View>

            {/* Category */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Category
              </Text>
              <View style={styles.chipRow}>
                {GOAL_CATEGORIES.map((cat) => {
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
                            ? colors.accent
                            : colors.background,
                          borderColor: active ? colors.accent : colors.border,
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          {
                            color: active
                              ? colors.onAccent
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {cat}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Timeline */}
            <View style={styles.fieldGroup}>
              <View style={styles.timelineHeader}>
                <Text style={[styles.label, { color: colors.textSecondary }]}>
                  Target timeline
                </Text>
                <Text style={[styles.targetText, { color: colors.primary }]}>
                  {formattedTarget}
                </Text>
              </View>

              <View style={styles.chipRow}>
                {TIMELINE_PRESETS.map((preset) => (
                  <Pressable
                    key={preset.label}
                    accessibilityRole="button"
                    onPress={() => {
                      hapticLight();
                      setTargetDate(addDays(new Date(), preset.days));
                    }}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      {preset.label}
                    </Text>
                  </Pressable>
                ))}
              </View>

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
                    value={targetDate}
                    mode="date"
                    display="compact"
                    themeVariant={colorScheme}
                    onChange={handleDateChange}
                  />
                </View>
              ) : (
                Platform.OS === "android" && (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => setShowAndroidPicker(true)}
                      style={[
                        styles.dateBtn,
                        {
                          backgroundColor: colors.background,
                          borderColor: colors.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name="calendar-outline"
                        size={16}
                        color={colors.primary}
                      />
                      <Text style={[styles.dateText, { color: colors.text }]}>
                        Pick custom date
                      </Text>
                    </Pressable>
                    {showAndroidPicker && (
                      <DateTimePicker
                        value={targetDate}
                        mode="date"
                        display="default"
                        onChange={handleDateChange}
                      />
                    )}
                  </>
                )
              )}
            </View>

            {/* Sub-goals */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Sub-goals
              </Text>

              {steps.map((step) => (
                <View
                  key={step.localKey}
                  style={[
                    styles.stepRow,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                    },
                  ]}
                >
                  <Pressable
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: step.done }}
                    hitSlop={6}
                    onPress={() => handleToggleStep(step.localKey)}
                    style={[
                      styles.stepCheck,
                      {
                        backgroundColor: step.done
                          ? colors.secondary
                          : "transparent",
                        borderColor: step.done
                          ? colors.secondary
                          : colors.border,
                      },
                    ]}
                  >
                    {step.done && (
                      <Ionicons
                        name="checkmark"
                        size={12}
                        color={colors.onSecondary}
                      />
                    )}
                  </Pressable>

                  <BottomSheetTextInput
                    value={step.title}
                    onChangeText={(val) =>
                      handleChangeStepTitle(step.localKey, val)
                    }
                    placeholder="Sub-goal step"
                    placeholderTextColor={colors.textMuted}
                    style={[
                      styles.stepInput,
                      {
                        color: step.done ? colors.textMuted : colors.text,
                      },
                    ]}
                  />

                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Remove sub-goal"
                    hitSlop={6}
                    onPress={() => handleRemoveStep(step.localKey)}
                  >
                    <Ionicons
                      name="close-circle-outline"
                      size={18}
                      color={colors.textMuted}
                    />
                  </Pressable>
                </View>
              ))}

              {/* Add new step row */}
              <View
                style={[
                  styles.addStepRow,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                  },
                ]}
              >
                <BottomSheetTextInput
                  value={newStepText}
                  onChangeText={setNewStepText}
                  placeholder="Add a sub-goal step..."
                  placeholderTextColor={colors.textMuted}
                  returnKeyType="done"
                  onSubmitEditing={handleAddStep}
                  style={[styles.stepInput, { color: colors.text }]}
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add sub-goal"
                  disabled={newStepText.trim().length === 0}
                  onPress={handleAddStep}
                  style={[
                    styles.addStepBtn,
                    {
                      backgroundColor:
                        newStepText.trim().length > 0
                          ? colors.accent
                          : colors.surfaceMuted,
                    },
                  ]}
                >
                  <Ionicons
                    name="add"
                    size={16}
                    color={
                      newStepText.trim().length > 0
                        ? colors.onAccent
                        : colors.textMuted
                    }
                  />
                </Pressable>
              </View>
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
                  : editingGoalId
                    ? "Save changes"
                    : "Create goal"}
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
  closeBtn: {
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
    gap: 7,
  },
  label: {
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
  multilineInput: {
    minHeight: 62,
    textAlignVertical: "top",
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
  chipText: {
    fontFamily: "font-medium",
    fontSize: 13,
  },
  timelineHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  targetText: {
    fontFamily: "font-semibold",
    fontSize: 13,
  },
  iosPickerWrap: {
    alignSelf: "flex-start",
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
    marginTop: 4,
  },
  dateBtn: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: 4,
  },
  dateText: {
    fontFamily: "font-medium",
    fontSize: 13.5,
  },
  stepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  stepCheck: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
  },
  stepInput: {
    flex: 1,
    fontFamily: "font-regular",
    fontSize: 14.5,
    paddingVertical: 2,
  },
  addStepRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 14,
    borderWidth: 1,
    paddingLeft: 14,
    paddingRight: 8,
    paddingVertical: 6,
  },
  addStepBtn: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  footer: {
    paddingHorizontal: 20,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  submitBtn: {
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

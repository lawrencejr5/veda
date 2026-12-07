import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker, {
  type DateTimePickerEvent,
} from '@react-native-community/datetimepicker';
import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  GOAL_CATEGORIES,
  type GoalCategory,
  type GoalItem,
} from '@/components/goals/goalsData';
import { addDays, toDateKey } from '@/components/schedules/scheduleData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

const TIMELINE_PRESETS = [
  { label: '1 week', days: 7 },
  { label: '2 weeks', days: 14 },
  { label: '1 month', days: 30 },
  { label: '3 months', days: 90 },
];

type AddGoalModalProps = {
  visible: boolean;
  onClose: () => void;
  onAdd: (goal: Omit<GoalItem, 'id'>) => void;
};

export function AddGoalModal({ visible, onClose, onAdd }: AddGoalModalProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<GoalCategory>('Personal');
  const [targetDate, setTargetDate] = useState<Date>(() =>
    addDays(new Date(), 14)
  );
  const [firstStep, setFirstStep] = useState('');
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);

  const resetForm = () => {
    setTitle('');
    setDescription('');
    setCategory('Personal');
    setTargetDate(addDays(new Date(), 14));
    setFirstStep('');
    setShowAndroidPicker(false);
  };

  const handleDateChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowAndroidPicker(false);
    }
    if (selected) {
      setTargetDate(selected);
    }
  };

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) return;

    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    const stepTitle = firstStep.trim() || `Complete "${trimmed}"`;

    onAdd({
      title: trimmed,
      description: description.trim(),
      category,
      targetDateKey: toDateKey(targetDate),
      milestones: [
        {
          id: `ms-${Date.now()}`,
          title: stepTitle,
          done: false,
        },
      ],
    });
    resetForm();
    onClose();
  };

  const canSubmit = title.trim().length > 0;
  const formattedTarget = targetDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        style={styles.overlay}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View style={styles.sheetHeader}>
            <Text style={[styles.sheetTitle, { color: colors.text }]}>
              New goal
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={[
                styles.closeBtn,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.formBody}
          >
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Goal
              </Text>
              <TextInput
                value={title}
                onChangeText={setTitle}
                placeholder="e.g. Ship beta to 50 users"
                placeholderTextColor={colors.textMuted}
                style={[
                  styles.input,
                  {
                    backgroundColor: colors.background,
                    borderColor: colors.border,
                    color: colors.text,
                  },
                ]}
                autoFocus
              />
            </View>

            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Why it matters (optional)
              </Text>
              <TextInput
                value={description}
                onChangeText={setDescription}
                placeholder="Short note on the outcome"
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
                      onPress={() => setCategory(cat)}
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
                    onPress={() =>
                      setTargetDate(addDays(new Date(), preset.days))
                    }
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

              {Platform.OS === 'ios' ? (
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
                    minimumDate={new Date()}
                    themeVariant={colorScheme}
                    onChange={handleDateChange}
                  />
                </View>
              ) : (
                Platform.OS === 'android' && (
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
                        minimumDate={new Date()}
                        onChange={handleDateChange}
                      />
                    )}
                  </>
                )
              )}
            </View>

            {/* First Step */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                First step (optional)
              </Text>
              <TextInput
                value={firstStep}
                onChangeText={setFirstStep}
                placeholder="e.g. Draft initial checklist"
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
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            disabled={!canSubmit}
            onPress={handleSubmit}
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
              Create goal
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    maxHeight: '86%',
    gap: 16,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontFamily: 'font-bold',
    fontSize: 20,
    letterSpacing: -0.3,
  },
  closeBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formBody: {
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: 'font-medium',
    fontSize: 12.5,
  },
  input: {
    fontFamily: 'font-regular',
    fontSize: 15,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: 'font-medium',
    fontSize: 13,
  },
  timelineHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  targetText: {
    fontFamily: 'font-semibold',
    fontSize: 13,
  },
  iosPickerWrap: {
    alignSelf: 'flex-start',
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
    marginTop: 4,
  },
  dateBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: 4,
  },
  dateText: {
    fontFamily: 'font-medium',
    fontSize: 13.5,
  },
  submitBtn: {
    borderRadius: 999,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitBtnText: {
    fontFamily: 'font-semibold',
    fontSize: 15.5,
  },
});

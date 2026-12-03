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
  formatDayHeading,
  formatTimeFromDate,
  type ScheduleCategory,
  type ScheduleItem,
} from '@/components/schedules/scheduleData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

const CATEGORIES: ScheduleCategory[] = ['Work', 'Focus', 'Personal'];
const DURATIONS = ['15m', '30m', '45m', '1h'];

type AddScheduleModalProps = {
  visible: boolean;
  selectedDateKey: string;
  onClose: () => void;
  onAdd: (item: Omit<ScheduleItem, 'id' | 'completed'>) => void;
};

export function AddScheduleModal({
  visible,
  selectedDateKey,
  onClose,
  onAdd,
}: AddScheduleModalProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [title, setTitle] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<ScheduleCategory>('Work');
  const [duration, setDuration] = useState('30m');
  const [timeDate, setTimeDate] = useState<Date>(() => {
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    return d;
  });
  const [showAndroidPicker, setShowAndroidPicker] = useState(false);

  const resetForm = () => {
    setTitle('');
    setLocation('');
    setCategory('Work');
    setDuration('30m');
    const d = new Date();
    d.setHours(9, 0, 0, 0);
    setTimeDate(d);
    setShowAndroidPicker(false);
  };

  const handleTimeChange = (_event: DateTimePickerEvent, selected?: Date) => {
    if (Platform.OS === 'android') {
      setShowAndroidPicker(false);
    }
    if (selected) {
      setTimeDate(selected);
    }
  };

  const handleSubmit = () => {
    const trimmed = title.trim();
    if (!trimmed) return;

    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    onAdd({
      dateKey: selectedDateKey,
      title: trimmed,
      time: formatTimeFromDate(timeDate),
      duration,
      location: location.trim() || undefined,
      category,
    });
    resetForm();
    onClose();
  };

  const canSubmit = title.trim().length > 0;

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
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.sheetHeader}>
            <View>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                New schedule
              </Text>
              <Text
                style={[styles.sheetSubtitle, { color: colors.textSecondary }]}
              >
                {formatDayHeading(selectedDateKey)}
              </Text>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={onClose}
              style={[
                styles.closeButton,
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
            {/* Title */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Title
              </Text>
              <TextInput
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
                autoFocus
              />
            </View>

            {/* Time & Duration */}
            <View style={styles.rowFields}>
              <View style={[styles.fieldGroup, styles.timeField]}>
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
                >
                  Time
                </Text>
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
                      if (Platform.OS === 'android') {
                        setShowAndroidPicker(true);
                      } else {
                        // Web fallback: advance by 30 minutes
                        setTimeDate(
                          (prev) => new Date(prev.getTime() + 30 * 60 * 1000)
                        );
                      }
                    }}
                    style={[
                      styles.timeButton,
                      {
                        backgroundColor: colors.background,
                        borderColor: colors.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="time-outline"
                      size={16}
                      color={colors.primary}
                    />
                    <Text style={[styles.timeValue, { color: colors.text }]}>
                      {formatTimeFromDate(timeDate)}
                    </Text>
                  </Pressable>
                )}

                {Platform.OS === 'android' && showAndroidPicker && (
                  <DateTimePicker
                    value={timeDate}
                    mode="time"
                    display="default"
                    onChange={handleTimeChange}
                  />
                )}
              </View>

              <View style={[styles.fieldGroup, styles.durationField]}>
                <Text
                  style={[styles.fieldLabel, { color: colors.textSecondary }]}
                >
                  Duration
                </Text>
                <View style={styles.chipRow}>
                  {DURATIONS.map((dur) => {
                    const active = dur === duration;
                    return (
                      <Pressable
                        key={dur}
                        accessibilityRole="button"
                        onPress={() => setDuration(dur)}
                        style={[
                          styles.smallChip,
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
                            styles.smallChipText,
                            {
                              color: active
                                ? colors.onPrimary
                                : colors.textSecondary,
                            },
                          ]}
                        >
                          {dur}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>
            </View>

            {/* Category */}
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
                      onPress={() => setCategory(cat)}
                      style={[
                        styles.catChip,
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
                          styles.catChipText,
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
              </View>
            </View>

            {/* Optional Note / Location */}
            <View style={styles.fieldGroup}>
              <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
                Location or note (optional)
              </Text>
              <TextInput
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
          </ScrollView>

          <Pressable
            accessibilityRole="button"
            disabled={!canSubmit}
            onPress={handleSubmit}
            style={({ pressed }) => [
              styles.submitBtn,
              {
                backgroundColor: canSubmit ? colors.primary : colors.surfaceMuted,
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
              Add to schedule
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
    maxHeight: '85%',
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
  sheetSubtitle: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
  },
  closeButton: {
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
  fieldLabel: {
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
  rowFields: {
    gap: 12,
  },
  timeField: {
    alignSelf: 'flex-start',
  },
  iosPickerWrap: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  timeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  timeValue: {
    fontFamily: 'font-semibold',
    fontSize: 14.5,
  },
  durationField: {},
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  smallChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  smallChipText: {
    fontFamily: 'font-semibold',
    fontSize: 13,
  },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  catChipText: {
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

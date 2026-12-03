import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { useSyncExternalStore } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';
import {
  getThemePreference,
  setThemePreference,
  subscribeThemePreference,
  type ThemePreference,
} from '@/constants/themePreference';

const THEME_OPTIONS: {
  id: ThemePreference;
  label: string;
  description: string;
  icon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    id: 'system',
    label: 'Device',
    description: 'Match system',
    icon: 'phone-portrait-outline',
  },
  {
    id: 'light',
    label: 'Light',
    description: 'Warm cream',
    icon: 'sunny-outline',
  },
  {
    id: 'dark',
    label: 'Dark',
    description: 'Charcoal',
    icon: 'moon-outline',
  },
];

export function ThemeSelectorCard() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const preference = useSyncExternalStore(
    subscribeThemePreference,
    getThemePreference,
    getThemePreference
  );

  const handleSelect = (next: ThemePreference) => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    void setThemePreference(next);
  };

  const statusCopy =
    preference === 'system'
      ? `Following your device setting (currently ${colorScheme})`
      : `Locked to ${preference} theme`;

  return (
    <View style={styles.section}>
      <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
        Appearance
      </Text>

      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            shadowColor: colors.shadow,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.titleGroup}>
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: colors.secondaryContainer },
              ]}
            >
              <Ionicons
                name="color-palette-outline"
                size={17}
                color={colors.onSecondaryContainer}
              />
            </View>
            <View>
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                App theme
              </Text>
              <Text
                style={[styles.cardSubtitle, { color: colors.textSecondary }]}
              >
                {statusCopy}
              </Text>
            </View>
          </View>
        </View>

        <View
          style={[
            styles.segmentedTrack,
            { backgroundColor: colors.background, borderColor: colors.divider },
          ]}
        >
          {THEME_OPTIONS.map((option) => {
            const isActive = preference === option.id;
            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityLabel={`${option.label} theme`}
                accessibilityState={{ selected: isActive }}
                onPress={() => handleSelect(option.id)}
                style={({ pressed }) => [
                  styles.segmentOption,
                  {
                    backgroundColor: isActive ? colors.primary : 'transparent',
                    opacity: pressed ? 0.82 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={option.icon}
                  size={16}
                  color={isActive ? colors.onPrimary : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.optionLabel,
                    {
                      color: isActive ? colors.onPrimary : colors.text,
                      fontFamily: isActive ? 'font-semibold' : 'font-medium',
                    },
                  ]}
                >
                  {option.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 16,
    gap: 8,
  },
  sectionLabel: {
    fontFamily: 'font-semibold',
    fontSize: 12.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    paddingHorizontal: 6,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 15,
    gap: 14,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: 'font-semibold',
    fontSize: 15.5,
  },
  cardSubtitle: {
    fontFamily: 'font-regular',
    fontSize: 12.5,
    marginTop: 1,
  },
  segmentedTrack: {
    flexDirection: 'row',
    borderRadius: 16,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
  },
  optionLabel: {
    fontSize: 13.5,
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export type SuggestionItem = {
  id: string;
  title: string;
  subtitle: string;
  prompt: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: 'primary' | 'secondary' | 'neutral';
};

const DEFAULT_SUGGESTIONS: SuggestionItem[] = [
  {
    id: 'plan-day',
    title: 'Plan your day',
    subtitle: 'Prioritize tasks & time blocks',
    prompt: 'Help me plan my day around my schedule and top priorities.',
    icon: 'sunny-outline',
    tone: 'primary',
  },
  {
    id: 'prep-meeting',
    title: 'Prep for a meeting',
    subtitle: 'Key talking points & agenda',
    prompt: 'Help me prepare talking points for my 7:00 AM meeting with Nyesom Wike.',
    icon: 'people-outline',
    tone: 'secondary',
  },
  {
    id: 'quick-note',
    title: 'Capture a thought',
    subtitle: 'Turn rough ideas into notes',
    prompt: 'Help me organize a few quick ideas into clear action items.',
    icon: 'sparkles-outline',
    tone: 'neutral',
  },
  {
    id: 'daily-recap',
    title: 'Review my week',
    subtitle: 'Spot patterns & open loops',
    prompt: 'Summarize what I should focus on to finish this week strong.',
    icon: 'analytics-outline',
    tone: 'primary',
  },
];

type SuggestionCardsProps = {
  suggestions?: SuggestionItem[];
  onSelectSuggestion: (suggestion: SuggestionItem) => void;
};

export function SuggestionCards({
  suggestions = DEFAULT_SUGGESTIONS,
  onSelectSuggestion,
}: SuggestionCardsProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const getBadgeColors = (tone: SuggestionItem['tone']) => {
    switch (tone) {
      case 'primary':
        return {
          bg: colors.primary,
          fg: colors.onPrimary,
        };
      case 'secondary':
        return {
          bg: colors.secondary,
          fg: colors.onSecondary,
        };
      default:
        return {
          bg: colors.surfaceMuted,
          fg: colors.text,
        };
    }
  };

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.scrollContent}
    >
      {suggestions.map((item) => {
        const badge = getBadgeColors(item.tone);
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => {
              if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              onSelectSuggestion(item);
            }}
            style={({ pressed }) => [
              styles.card,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
                transform: [{ scale: pressed ? 0.97 : 1 }],
              },
            ]}
          >
            <View style={styles.cardTopRow}>
              <View style={[styles.iconBadge, { backgroundColor: badge.bg }]}>
                <Ionicons name={item.icon} size={18} color={badge.fg} />
              </View>
              <Ionicons
                name="arrow-up-outline"
                size={16}
                color={colors.textMuted}
                style={styles.diagonalArrow}
              />
            </View>

            <View style={styles.cardTextGroup}>
              <Text
                style={[styles.cardTitle, { color: colors.text }]}
                numberOfLines={1}
              >
                {item.title}
              </Text>
              <Text
                style={[styles.cardSubtitle, { color: colors.textSecondary }]}
                numberOfLines={2}
              >
                {item.subtitle}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 20,
    gap: 12,
    paddingVertical: 4,
  },
  card: {
    width: 168,
    minHeight: 132,
    borderRadius: 22,
    borderWidth: 1,
    padding: 15,
    justifyContent: 'space-between',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 2,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  diagonalArrow: {
    transform: [{ rotate: '45deg' }],
  },
  cardTextGroup: {
    marginTop: 14,
    gap: 4,
  },
  cardTitle: {
    fontFamily: 'font-semibold',
    fontSize: 15,
    letterSpacing: -0.2,
  },
  cardSubtitle: {
    fontFamily: 'font-regular',
    fontSize: 12.5,
    lineHeight: 17,
  },
});

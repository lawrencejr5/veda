import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";

export type SuggestionItem = {
  id: string;
  title: string;
  prompt: string;
  icon: keyof typeof Ionicons.glyphMap;
  tone: "primary" | "secondary" | "neutral";
};

const DEFAULT_SUGGESTIONS: SuggestionItem[] = [
  {
    id: "plan-day",
    title: "Plan your day",
    prompt: "Help me plan my day around my schedule and top priorities.",
    icon: "sunny-outline",
    tone: "primary",
  },
  {
    id: "prep-meeting",
    title: "Prep for a meeting",
    prompt:
      "Help me prepare talking points for my 7:00 AM meeting with Nyesom Wike.",
    icon: "people-outline",
    tone: "secondary",
  },
  {
    id: "quick-note",
    title: "Capture a thought",
    prompt: "Help me organize a few quick ideas into clear action items.",
    icon: "sparkles-outline",
    tone: "neutral",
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

  const getBadgeColors = (tone: SuggestionItem["tone"]) => {
    switch (tone) {
      case "primary":
        return {
          bg: colors.primary,
          fg: colors.onPrimary,
        };
      case "secondary":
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
    <View style={styles.pillGrid}>
      {suggestions.map((item) => {
        const badge = getBadgeColors(item.tone);
        return (
          <Pressable
            key={item.id}
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => {
              if (Platform.OS !== "web") {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              onSelectSuggestion(item);
            }}
            style={({ pressed }) => [
              styles.pill,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
                transform: [{ scale: pressed ? 0.96 : 1 }],
              },
            ]}
          >
            <View style={[styles.iconBadge, { backgroundColor: badge.bg }]}>
              <Ionicons name={item.icon} size={13} color={badge.fg} />
            </View>
            <Text style={[styles.pillTitle, { color: colors.text }]}>
              {item.title}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  pillGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    paddingHorizontal: 20,
    gap: 8,
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingLeft: 7,
    paddingRight: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 6,
    elevation: 1,
  },
  iconBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  pillTitle: {
    fontFamily: "font-medium",
    fontSize: 13,
    letterSpacing: -0.1,
  },
});

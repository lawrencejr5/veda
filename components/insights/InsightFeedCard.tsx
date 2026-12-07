import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import {
  getPlatformIcon,
  type InsightEntry,
} from '@/components/insights/insightsData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type InsightFeedCardProps = {
  insight: InsightEntry;
  onPressCard: (insight: InsightEntry) => void;
  onPressQuickAction: (insight: InsightEntry) => void;
  onToggleHandled: (id: string) => void;
};

export function InsightFeedCard({
  insight,
  onPressCard,
  onPressQuickAction,
  onToggleHandled,
}: InsightFeedCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const haptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${insight.sourceLabel}: ${insight.title}`}
      onPress={() => {
        haptic();
        onPressCard(insight);
      }}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          opacity: insight.handled ? 0.5 : pressed ? 0.92 : 1,
          transform: [{ scale: pressed ? 0.99 : 1 }],
        },
      ]}
    >
      <View style={styles.metaRow}>
        <View
          style={[styles.iconCircle, { backgroundColor: colors.surfaceMuted }]}
        >
          <Ionicons
            name={getPlatformIcon(insight.platform)}
            size={15}
            color={colors.textSecondary}
          />
        </View>
        <Text
          style={[styles.metaText, { color: colors.textMuted }]}
          numberOfLines={1}
        >
          {insight.sender}
        </Text>

        {insight.isPriority && !insight.handled && (
          <View
            style={[styles.priorityPill, { backgroundColor: colors.primary }]}
          >
            <Text style={[styles.priorityText, { color: colors.onPrimary }]}>
              Priority
            </Text>
          </View>
        )}

        <Text style={[styles.metaTime, { color: colors.textMuted }]}>
          {insight.timeAgo}
        </Text>
      </View>

      <View style={styles.textBlock}>
        <Text
          style={[
            styles.title,
            {
              color: colors.text,
              textDecorationLine: insight.handled ? 'line-through' : 'none',
            },
          ]}
        >
          {insight.title}
        </Text>
        <Text
          style={[styles.summary, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          {insight.summary}
        </Text>
      </View>

      <View style={styles.footer}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            haptic();
            onPressQuickAction(insight);
          }}
          style={({ pressed }) => [
            styles.actionButton,
            {
              backgroundColor: colors.accent,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[styles.actionText, { color: colors.onAccent }]}>
            {insight.actionLabel}
          </Text>
          <Ionicons name="arrow-forward" size={14} color={colors.onAccent} />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            insight.handled ? 'Mark as not handled' : 'Mark as handled'
          }
          hitSlop={8}
          onPress={() => {
            haptic();
            onToggleHandled(insight.id);
          }}
          style={styles.checkButton}
        >
          <View
            style={[
              StyleSheet.absoluteFill,
              styles.checkFill,
              {
                backgroundColor: insight.handled
                  ? colors.secondary
                  : colors.textSecondary,
                opacity: insight.handled ? 1 : 0.14,
              },
            ]}
          />
          <Ionicons
            name="checkmark"
            size={17}
            color={insight.handled ? colors.onSecondary : colors.textSecondary}
          />
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 28,
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 14,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metaText: {
    flex: 1,
    fontFamily: 'font-medium',
    fontSize: 13,
  },
  priorityPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: 999,
  },
  priorityText: {
    fontFamily: 'font-semibold',
    fontSize: 11,
  },
  metaTime: {
    fontFamily: 'font-regular',
    fontSize: 12,
  },
  textBlock: {
    gap: 6,
  },
  title: {
    fontFamily: 'font-bold',
    fontSize: 19,
    lineHeight: 24,
    letterSpacing: -0.4,
  },
  summary: {
    fontFamily: 'font-regular',
    fontSize: 14,
    lineHeight: 20,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    height: 38,
    paddingHorizontal: 16,
    borderRadius: 19,
  },
  actionText: {
    fontFamily: 'font-semibold',
    fontSize: 13.5,
  },
  checkButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkFill: {
    borderRadius: 19,
  },
});

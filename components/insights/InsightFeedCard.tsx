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

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${insight.sourceLabel}: ${insight.title}`}
      onPress={() => {
        triggerHaptic();
        onPressCard(insight);
      }}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor:
            insight.isPriority && !insight.handled
              ? colors.primary
              : colors.border,
          shadowColor: colors.shadow,
          opacity: pressed ? 0.9 : insight.handled ? 0.62 : 1,
        },
      ]}
    >
      {/* Top Row: Source + Priority + Time */}
      <View style={styles.topRow}>
        <View style={styles.sourceGroup}>
          <View
            style={[
              styles.platformBadge,
              {
                backgroundColor:
                  insight.isPriority && !insight.handled
                    ? colors.primary
                    : colors.surfaceMuted,
              },
            ]}
          >
            <Ionicons
              name={getPlatformIcon(insight.platform)}
              size={14}
              color={
                insight.isPriority && !insight.handled
                  ? colors.onPrimary
                  : colors.textSecondary
              }
            />
          </View>

          <View>
            <Text style={[styles.sourceText, { color: colors.text }]}>
              {insight.sourceLabel} · {insight.sender}
            </Text>
          </View>
        </View>

        <View style={styles.topRight}>
          {insight.isPriority && !insight.handled && (
            <View
              style={[
                styles.priorityTag,
                { backgroundColor: colors.primaryContainer },
              ]}
            >
              <Text
                style={[
                  styles.priorityTagText,
                  { color: colors.onPrimaryContainer },
                ]}
              >
                Priority
              </Text>
            </View>
          )}
          <Text style={[styles.timeText, { color: colors.textMuted }]}>
            {insight.timeAgo}
          </Text>
        </View>
      </View>

      {/* Headline & Summary */}
      <View style={styles.bodyGroup}>
        <Text
          style={[
            styles.titleText,
            {
              color: colors.text,
              textDecorationLine: insight.handled ? 'line-through' : 'none',
            },
          ]}
          numberOfLines={1}
        >
          {insight.title}
        </Text>
        <Text
          style={[styles.summaryText, { color: colors.textSecondary }]}
          numberOfLines={2}
        >
          {insight.summary}
        </Text>
      </View>

      {/* Footer Actions */}
      <View style={styles.footerRow}>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            triggerHaptic();
            onPressQuickAction(insight);
          }}
          style={({ pressed }) => [
            styles.actionPill,
            {
              backgroundColor: colors.secondaryContainer,
              opacity: pressed ? 0.78 : 1,
            },
          ]}
        >
          <Text
            style={[
              styles.actionPillText,
              { color: colors.onSecondaryContainer },
            ]}
          >
            {insight.actionLabel}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={12}
            color={colors.onSecondaryContainer}
          />
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            insight.handled ? 'Mark as unhandled' : 'Mark as handled'
          }
          onPress={() => {
            triggerHaptic();
            onToggleHandled(insight.id);
          }}
          style={({ pressed }) => [
            styles.doneBtn,
            {
              backgroundColor: insight.handled
                ? colors.secondary
                : colors.surfaceMuted,
              opacity: pressed ? 0.78 : 1,
            },
          ]}
        >
          <Ionicons
            name={insight.handled ? 'checkmark' : 'checkmark-outline'}
            size={14}
            color={insight.handled ? colors.onSecondary : colors.textSecondary}
          />
          <Text
            style={[
              styles.doneBtnText,
              {
                color: insight.handled
                  ? colors.onSecondary
                  : colors.textSecondary,
              },
            ]}
          >
            {insight.handled ? 'Handled' : 'Done'}
          </Text>
        </Pressable>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 15,
    gap: 11,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sourceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  platformBadge: {
    width: 28,
    height: 28,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceText: {
    fontFamily: 'font-medium',
    fontSize: 12.5,
  },
  topRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  priorityTag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  priorityTagText: {
    fontFamily: 'font-semibold',
    fontSize: 10.5,
  },
  timeText: {
    fontFamily: 'font-regular',
    fontSize: 11.5,
  },
  bodyGroup: {
    gap: 4,
  },
  titleText: {
    fontFamily: 'font-semibold',
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  summaryText: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 2,
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
  },
  actionPillText: {
    fontFamily: 'font-medium',
    fontSize: 12.5,
  },
  doneBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
  },
  doneBtnText: {
    fontFamily: 'font-medium',
    fontSize: 12,
  },
});

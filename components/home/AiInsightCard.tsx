import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export type AiInsightItem = {
  id: string;
  source: string;
  timeAgo: string;
  message: string;
  actionLabel: string;
  prompt: string;
};

const DEFAULT_INSIGHT: AiInsightItem = {
  id: 'insight-njfp',
  source: 'Email · NJFP',
  timeAgo: '12m ago',
  message:
    'Hey, you got an email from NJFP telling you to submit your verification documents before 5:00 PM today.',
  actionLabel: 'Draft reply with Veda',
  prompt:
    'Help me review the NJFP email and draft my document submission.',
};

type AiInsightCardProps = {
  insight?: AiInsightItem;
  onPressInsight?: (insight: AiInsightItem) => void;
};

export function AiInsightCard({
  insight = DEFAULT_INSIGHT,
  onPressInsight,
}: AiInsightCardProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          AI insight
        </Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="See all insights"
          onPress={() => {
            triggerHaptic();
            router.push('/insights');
          }}
          style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
        >
          <Text style={[styles.seeAllText, { color: colors.textSecondary }]}>
            See all
          </Text>
        </Pressable>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={insight.message}
        onPress={() => {
          triggerHaptic();
          onPressInsight?.(insight);
        }}
        style={({ pressed }) => [
          styles.card,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
            shadowColor: colors.shadow,
            transform: [{ scale: pressed ? 0.985 : 1 }],
          },
        ]}
      >
        <View style={styles.topRow}>
          <View style={styles.sourceGroup}>
            <View
              style={[
                styles.sparkleBadge,
                { backgroundColor: colors.secondary },
              ]}
            >
              <Ionicons name="sparkles" size={13} color={colors.onSecondary} />
            </View>
            <Text style={[styles.sourceText, { color: colors.text }]}>
              {insight.source}
            </Text>
          </View>

          <Text style={[styles.timeText, { color: colors.textMuted }]}>
            {insight.timeAgo}
          </Text>
        </View>

        <Text
          style={[styles.messageText, { color: colors.textSecondary }]}
          numberOfLines={3}
        >
          {insight.message}
        </Text>

        <View style={styles.footerRow}>
          <View
            style={[
              styles.actionPill,
              { backgroundColor: colors.secondaryContainer },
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
          </View>
        </View>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    paddingHorizontal: 20,
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: 'font-semibold',
    fontSize: 16,
    letterSpacing: -0.2,
  },
  seeAllText: {
    fontFamily: 'font-medium',
    fontSize: 13.5,
  },
  card: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 15,
    gap: 10,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sourceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkleBadge: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceText: {
    fontFamily: 'font-semibold',
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  timeText: {
    fontFamily: 'font-regular',
    fontSize: 12,
  },
  messageText: {
    fontFamily: 'font-regular',
    fontSize: 14,
    lineHeight: 20,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
  },
  actionPillText: {
    fontFamily: 'font-medium',
    fontSize: 12,
  },
});

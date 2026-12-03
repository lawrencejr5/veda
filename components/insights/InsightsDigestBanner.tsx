import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type InsightsDigestBannerProps = {
  priorityCount: number;
  emailCount: number;
  socialCount: number;
  onPressBriefMe: () => void;
};

export function InsightsDigestBanner({
  priorityCount,
  emailCount,
  socialCount,
  onPressBriefMe,
}: InsightsDigestBannerProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: colors.primaryContainer },
      ]}
    >
      <View style={[styles.card, { backgroundColor: colors.surface }]}>
        <View style={styles.topRow}>
          <View style={styles.titleGroup}>
            <View
              style={[
                styles.sparkleCircle,
                { backgroundColor: colors.secondary },
              ]}
            >
              <Ionicons
                name="sparkles"
                size={14}
                color={colors.onSecondary}
              />
            </View>
            <Text style={[styles.title, { color: colors.text }]}>
              Today’s AI Digest
            </Text>
          </View>

          <View
            style={[
              styles.livePill,
              { backgroundColor: colors.secondaryContainer },
            ]}
          >
            <View
              style={[styles.liveDot, { backgroundColor: colors.secondary }]}
            />
            <Text
              style={[
                styles.liveText,
                { color: colors.onSecondaryContainer },
              ]}
            >
              Synced
            </Text>
          </View>
        </View>

        <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
          {priorityCount > 0
            ? `You have ${priorityCount} priority ${priorityCount === 1 ? 'item' : 'items'} needing attention across ${emailCount} email and ${socialCount} social updates.`
            : 'All priority items are handled. You’re caught up across your inbox and socials.'}
        </Text>

        <View style={styles.footerRow}>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              onPressBriefMe();
            }}
            style={({ pressed }) => [
              styles.briefButton,
              {
                backgroundColor: colors.accent,
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <Ionicons
              name="mic-outline"
              size={14}
              color={colors.onAccent}
            />
            <Text style={[styles.briefButtonText, { color: colors.onAccent }]}>
              Brief me with Veda
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 10,
  },
  card: {
    borderRadius: 18,
    padding: 15,
    gap: 10,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sparkleCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: 'font-bold',
    fontSize: 16,
    letterSpacing: -0.2,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  liveText: {
    fontFamily: 'font-medium',
    fontSize: 11.5,
  },
  summaryText: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
    lineHeight: 19.5,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  briefButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 999,
  },
  briefButtonText: {
    fontFamily: 'font-semibold',
    fontSize: 12.5,
  },
});

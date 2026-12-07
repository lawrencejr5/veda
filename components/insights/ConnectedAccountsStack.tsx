import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import { type ConnectedAccount } from '@/components/insights/insightsData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

const MAX_VISIBLE = 5;
const AVATAR_SIZE = 34;
const OVERLAP = 11;

type ConnectedAccountsStackProps = {
  accounts: ConnectedAccount[];
  onPress: () => void;
};

export function ConnectedAccountsStack({
  accounts,
  onPress,
}: ConnectedAccountsStackProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const connected = accounts.filter((account) => account.connected);
  const visible = connected.slice(0, MAX_VISIBLE);
  const extra = connected.length - visible.length;

  const tones = [
    { bg: colors.primary, fg: colors.onPrimary },
    { bg: colors.secondary, fg: colors.onSecondary },
    { bg: colors.accent, fg: colors.onAccent },
  ];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Manage connected apps"
      onPress={() => {
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onPress();
      }}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surface, opacity: pressed ? 0.85 : 1 },
      ]}
    >
      <View style={styles.stack}>
        {visible.map((account, index) => {
          const tone = tones[index % tones.length];
          return (
            <View
              key={account.id}
              style={[
                styles.avatar,
                {
                  backgroundColor: tone.bg,
                  borderColor: colors.surface,
                  marginLeft: index === 0 ? 0 : -OVERLAP,
                  zIndex: visible.length - index,
                },
              ]}
            >
              <Ionicons name={account.icon} size={15} color={tone.fg} />
            </View>
          );
        })}
        {extra > 0 && (
          <View
            style={[
              styles.avatar,
              {
                backgroundColor: colors.surfaceMuted,
                borderColor: colors.surface,
                marginLeft: -OVERLAP,
              },
            ]}
          >
            <Text style={[styles.extraText, { color: colors.textSecondary }]}>
              +{extra}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.textWrap}>
        <Text style={[styles.title, { color: colors.text }]}>
          {connected.length} connected{' '}
          {connected.length === 1 ? 'app' : 'apps'}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          Manage or add more
        </Text>
      </View>

      <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginHorizontal: 16,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 24,
  },
  stack: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatar: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  extraText: {
    fontFamily: 'font-semibold',
    fontSize: 11.5,
  },
  textWrap: {
    flex: 1,
    gap: 1,
  },
  title: {
    fontFamily: 'font-semibold',
    fontSize: 14.5,
    letterSpacing: -0.2,
  },
  subtitle: {
    fontFamily: 'font-regular',
    fontSize: 12.5,
  },
});

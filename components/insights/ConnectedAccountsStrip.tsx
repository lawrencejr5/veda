import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { type ConnectedAccount } from '@/components/insights/insightsData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type ConnectedAccountsStripProps = {
  accounts: ConnectedAccount[];
  onPressAccount: (account: ConnectedAccount) => void;
};

export function ConnectedAccountsStrip({
  accounts,
  onPressAccount,
}: ConnectedAccountsStripProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const connectedCount = accounts.filter((a) => a.connected).length;

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>
          Connected accounts
        </Text>
        <Text style={[styles.countText, { color: colors.textMuted }]}>
          {connectedCount}/{accounts.length} active
        </Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {accounts.map((account) => (
          <Pressable
            key={account.id}
            accessibilityRole="button"
            accessibilityLabel={`${account.name}, ${account.connected ? 'connected' : 'not connected'}`}
            onPress={() => {
              if (Platform.OS !== 'web') {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              }
              onPressAccount(account);
            }}
            style={({ pressed }) => [
              styles.accountChip,
              {
                backgroundColor: account.connected
                  ? colors.surface
                  : colors.background,
                borderColor: account.connected ? colors.border : colors.divider,
                borderStyle: account.connected ? 'solid' : 'dashed',
                opacity: pressed ? 0.78 : 1,
              },
            ]}
          >
            <View
              style={[
                styles.iconWrap,
                {
                  backgroundColor: account.connected
                    ? colors.secondaryContainer
                    : colors.surfaceMuted,
                },
              ]}
            >
              <Ionicons
                name={account.icon}
                size={15}
                color={
                  account.connected
                    ? colors.onSecondaryContainer
                    : colors.textMuted
                }
              />
            </View>

            <View style={styles.accountText}>
              <View style={styles.nameRow}>
                <Text
                  style={[
                    styles.accountName,
                    {
                      color: account.connected
                        ? colors.text
                        : colors.textSecondary,
                    },
                  ]}
                >
                  {account.name}
                </Text>
                {account.connected && (
                  <View
                    style={[
                      styles.statusDot,
                      { backgroundColor: colors.secondary },
                    ]}
                  />
                )}
              </View>
              <Text
                style={[styles.accountHandle, { color: colors.textMuted }]}
                numberOfLines={1}
              >
                {account.connected ? account.handle : 'Tap to connect'}
              </Text>
            </View>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 8,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  sectionTitle: {
    fontFamily: 'font-semibold',
    fontSize: 15,
    letterSpacing: -0.2,
  },
  countText: {
    fontFamily: 'font-regular',
    fontSize: 12.5,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
  },
  accountChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: 16,
    borderWidth: 1,
    minWidth: 138,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  accountText: {
    flex: 1,
    gap: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  accountName: {
    fontFamily: 'font-semibold',
    fontSize: 13,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  accountHandle: {
    fontFamily: 'font-regular',
    fontSize: 11,
    maxWidth: 94,
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import {
  setAccountConnected,
  useAccounts,
} from '@/components/insights/accountsStore';
import { type ConnectedAccount } from '@/components/insights/insightsData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function ConnectedAppsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();

  const accounts = useAccounts();
  const connected = accounts.filter((a) => a.connected);
  const available = accounts.filter((a) => !a.connected);

  const haptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleConnect = (account: ConnectedAccount) => {
    haptic();
    Alert.alert(
      `Connect ${account.name}`,
      `Let Veda read ${account.name} to surface insights? (Simulated for now)`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Connect',
          onPress: () => setAccountConnected(account.id, true),
        },
      ]
    );
  };

  const handleDisconnect = (account: ConnectedAccount) => {
    haptic();
    Alert.alert(
      `Disconnect ${account.name}?`,
      'Veda will stop generating insights from this app.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Disconnect',
          style: 'destructive',
          onPress: () => setAccountConnected(account.id, false),
        },
      ]
    );
  };

  const renderRow = (account: ConnectedAccount, isLast: boolean) => (
    <View
      key={account.id}
      style={[
        styles.row,
        !isLast && {
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.divider,
        },
      ]}
    >
      <View
        style={[
          styles.rowIcon,
          {
            backgroundColor: account.connected
              ? colors.accent
              : colors.surfaceMuted,
          },
        ]}
      >
        <Ionicons
          name={account.icon}
          size={19}
          color={account.connected ? colors.onAccent : colors.textSecondary}
        />
      </View>

      <View style={styles.rowText}>
        <Text style={[styles.rowName, { color: colors.text }]}>
          {account.name}
        </Text>
        <Text
          style={[styles.rowSub, { color: colors.textMuted }]}
          numberOfLines={1}
        >
          {account.connected ? account.handle : account.tagline}
        </Text>
      </View>

      {account.connected ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Disconnect ${account.name}`}
          onPress={() => handleDisconnect(account)}
          style={({ pressed }) => [
            styles.pill,
            {
              backgroundColor: colors.surfaceMuted,
              opacity: pressed ? 0.8 : 1,
            },
          ]}
        >
          <View style={[styles.liveDot, { backgroundColor: colors.secondary }]} />
          <Text style={[styles.pillText, { color: colors.textSecondary }]}>
            Connected
          </Text>
        </Pressable>
      ) : (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Connect ${account.name}`}
          onPress={() => handleConnect(account)}
          style={({ pressed }) => [
            styles.pill,
            { backgroundColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Text style={[styles.pillText, { color: colors.onPrimary }]}>
            Connect
          </Text>
        </Pressable>
      )}
    </View>
  );

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() => {
            haptic();
            router.back();
          }}
          style={({ pressed }) => [
            styles.backButton,
            { backgroundColor: colors.surface, opacity: pressed ? 0.8 : 1 },
          ]}
        >
          <Ionicons name="chevron-back" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>
          Connected apps
        </Text>
      </View>

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Text style={[styles.intro, { color: colors.textSecondary }]}>
          Veda reads these apps to build your insights. Connect more to see the
          full picture.
        </Text>

        {connected.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              Connected · {connected.length}
            </Text>
            <View style={[styles.group, { backgroundColor: colors.surface }]}>
              {connected.map((account, index) =>
                renderRow(account, index === connected.length - 1)
              )}
            </View>
          </View>
        )}

        {available.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
              Add more
            </Text>
            <View style={[styles.group, { backgroundColor: colors.surface }]}>
              {available.map((account, index) =>
                renderRow(account, index === available.length - 1)
              )}
            </View>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: 'font-bold',
    fontSize: 22,
    letterSpacing: -0.5,
  },
  content: {
    paddingTop: 4,
    gap: 22,
  },
  intro: {
    fontFamily: 'font-regular',
    fontSize: 14,
    lineHeight: 20,
    paddingHorizontal: 24,
  },
  section: {
    gap: 8,
  },
  sectionLabel: {
    fontFamily: 'font-semibold',
    fontSize: 12.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    paddingHorizontal: 26,
  },
  group: {
    marginHorizontal: 16,
    borderRadius: 26,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowIcon: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowName: {
    fontFamily: 'font-semibold',
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  rowSub: {
    fontFamily: 'font-regular',
    fontSize: 12.5,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: 17,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  pillText: {
    fontFamily: 'font-semibold',
    fontSize: 12.5,
  },
});

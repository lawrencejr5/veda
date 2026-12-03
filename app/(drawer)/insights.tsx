import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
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

import { HomeHeader } from '@/components/home/HomeHeader';
import { ConnectedAccountsStrip } from '@/components/insights/ConnectedAccountsStrip';
import { InsightDetailModal } from '@/components/insights/InsightDetailModal';
import { InsightFeedCard } from '@/components/insights/InsightFeedCard';
import { InsightsDigestBanner } from '@/components/insights/InsightsDigestBanner';
import {
  type ConnectedAccount,
  createInitialAccounts,
  createInitialInsights,
  INSIGHT_FILTERS,
  type InsightEntry,
  type InsightFilter,
} from '@/components/insights/insightsData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function InsightsScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();

  const [accounts, setAccounts] = useState<ConnectedAccount[]>(() =>
    createInitialAccounts()
  );
  const [insights, setInsights] = useState<InsightEntry[]>(() =>
    createInitialInsights()
  );
  const [selectedFilter, setSelectedFilter] = useState<InsightFilter>('All');
  const [selectedInsight, setSelectedInsight] = useState<InsightEntry | null>(
    null
  );

  const connectedPlatformIds = useMemo(
    () => new Set(accounts.filter((a) => a.connected).map((a) => a.id)),
    [accounts]
  );

  const activeInsights = useMemo(
    () => insights.filter((item) => connectedPlatformIds.has(item.platform)),
    [insights, connectedPlatformIds]
  );

  const filteredInsights = useMemo(() => {
    return activeInsights.filter((item) => {
      if (selectedFilter === 'All') return true;
      if (selectedFilter === 'Priority') return item.isPriority && !item.handled;
      return item.category === selectedFilter;
    });
  }, [activeInsights, selectedFilter]);

  const digestStats = useMemo(() => {
    const open = activeInsights.filter((i) => !i.handled);
    return {
      priorityCount: open.filter((i) => i.isPriority).length,
      emailCount: open.filter((i) => i.category === 'Email').length,
      socialCount: open.filter((i) => i.category === 'Socials').length,
    };
  }, [activeInsights]);

  const handlePressAccount = (account: ConnectedAccount) => {
    if (!account.connected) {
      Alert.alert(
        `Connect ${account.name}`,
        `Simulate connecting your ${account.name} account to pull insights into Veda?`,
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Connect',
            onPress: () => {
              setAccounts((prev) =>
                prev.map((a) =>
                  a.id === account.id
                    ? { ...a, connected: true, handle: 'Synced' }
                    : a
                )
              );
            },
          },
        ]
      );
      return;
    }

    if (account.id === 'gmail') setSelectedFilter('Email');
    else if (account.id === 'calendar') setSelectedFilter('Calendar');
    else setSelectedFilter('Socials');
  };

  const handleToggleHandled = (id: string) => {
    setInsights((prev) =>
      prev.map((item) =>
        item.id === id ? { ...item, handled: !item.handled } : item
      )
    );
  };

  const handleDismiss = (id: string) => {
    setInsights((prev) => prev.filter((item) => item.id !== id));
  };

  const handleAskVeda = (insight: InsightEntry) => {
    setSelectedInsight(null);
    Alert.alert('Ready for Veda', insight.prompt, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Go to Home', onPress: () => router.push('/') },
    ]);
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <HomeHeader
        title="Insights"
        showBrandDot={false}
        onPressNotifications={() =>
          Alert.alert('Notifications', 'You have no new notifications.')
        }
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Daily AI Digest Banner */}
        <InsightsDigestBanner
          priorityCount={digestStats.priorityCount}
          emailCount={digestStats.emailCount}
          socialCount={digestStats.socialCount}
          onPressBriefMe={() =>
            Alert.alert(
              'Veda Daily Briefing',
              `You have ${digestStats.priorityCount} priority items across ${digestStats.emailCount} emails and ${digestStats.socialCount} social updates.`
            )
          }
        />

        {/* Connected Accounts Status Strip */}
        <ConnectedAccountsStrip
          accounts={accounts}
          onPressAccount={handlePressAccount}
        />

        {/* Source Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {INSIGHT_FILTERS.map((filter) => {
            const active = filter === selectedFilter;
            return (
              <Pressable
                key={filter}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => {
                  if (Platform.OS !== 'web') {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                  setSelectedFilter(filter);
                }}
                style={({ pressed }) => [
                  styles.filterChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    {
                      color: active ? colors.onPrimary : colors.textSecondary,
                      fontFamily: active ? 'font-semibold' : 'font-medium',
                    },
                  ]}
                >
                  {filter}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Insights Feed */}
        <View style={styles.feedList}>
          {filteredInsights.length === 0 ? (
            <View
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons
                name="sparkles-outline"
                size={26}
                color={colors.secondary}
              />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                All clear here
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                No insights match the “{selectedFilter}” filter right now.
              </Text>
              {selectedFilter !== 'All' && (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setSelectedFilter('All')}
                  style={[
                    styles.resetBtn,
                    { backgroundColor: colors.secondaryContainer },
                  ]}
                >
                  <Text
                    style={[
                      styles.resetBtnText,
                      { color: colors.onSecondaryContainer },
                    ]}
                  >
                    Show all insights
                  </Text>
                </Pressable>
              )}
            </View>
          ) : (
            filteredInsights.map((insight) => (
              <InsightFeedCard
                key={insight.id}
                insight={insight}
                onPressCard={setSelectedInsight}
                onPressQuickAction={handleAskVeda}
                onToggleHandled={handleToggleHandled}
              />
            ))
          )}
        </View>
      </ScrollView>

      <InsightDetailModal
        insight={selectedInsight}
        onClose={() => setSelectedInsight(null)}
        onAskVeda={handleAskVeda}
        onToggleHandled={handleToggleHandled}
        onDismiss={handleDismiss}
      />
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
  scrollContent: {
    paddingTop: 4,
    gap: 18,
  },
  filterRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  filterChipText: {
    fontSize: 13.5,
  },
  feedList: {
    paddingHorizontal: 16,
    gap: 12,
  },
  emptyCard: {
    borderRadius: 22,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: {
    fontFamily: 'font-semibold',
    fontSize: 16,
  },
  emptySubtitle: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
    textAlign: 'center',
  },
  resetBtn: {
    marginTop: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  resetBtnText: {
    fontFamily: 'font-semibold',
    fontSize: 13,
  },
});

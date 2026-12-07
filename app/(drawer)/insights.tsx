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
import { useAccounts } from '@/components/insights/accountsStore';
import { ConnectedAccountsStack } from '@/components/insights/ConnectedAccountsStack';
import { InsightDetailModal } from '@/components/insights/InsightDetailModal';
import { InsightFeedCard } from '@/components/insights/InsightFeedCard';
import {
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

  const accounts = useAccounts();
  const [insights, setInsights] = useState<InsightEntry[]>(() =>
    createInitialInsights()
  );
  const [selectedFilter, setSelectedFilter] = useState<InsightFilter>('All');
  const [selectedInsight, setSelectedInsight] = useState<InsightEntry | null>(
    null
  );

  const activeInsights = useMemo(() => {
    const connectedIds = new Set(
      accounts.filter((a) => a.connected).map((a) => a.id)
    );
    return insights.filter((item) => connectedIds.has(item.platform));
  }, [insights, accounts]);

  const filteredInsights = useMemo(() => {
    return activeInsights.filter((item) => {
      if (selectedFilter === 'All') return true;
      if (selectedFilter === 'Priority') return item.isPriority && !item.handled;
      return item.category === selectedFilter;
    });
  }, [activeInsights, selectedFilter]);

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
        {/* Category pills */}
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
                  styles.filterPill,
                  {
                    backgroundColor: active ? colors.accent : colors.surface,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    {
                      color: active ? colors.onAccent : colors.textSecondary,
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

        {/* Connected apps stack */}
        <ConnectedAccountsStack
          accounts={accounts}
          onPress={() => router.push('/connected-apps')}
        />

        {/* Feed */}
        <View style={styles.feed}>
          {filteredInsights.length === 0 ? (
            <View style={styles.empty}>
              <View
                style={[
                  styles.emptyIcon,
                  { backgroundColor: colors.surfaceMuted },
                ]}
              >
                <Ionicons
                  name="sparkles-outline"
                  size={22}
                  color={colors.textSecondary}
                />
              </View>
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                Nothing here
              </Text>
              <Text
                style={[styles.emptySubtitle, { color: colors.textSecondary }]}
              >
                No insights under “{selectedFilter}” right now.
              </Text>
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
    gap: 14,
  },
  filterRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  filterPill: {
    height: 38,
    paddingHorizontal: 18,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterText: {
    fontSize: 14,
  },
  feed: {
    paddingHorizontal: 16,
    gap: 12,
    marginTop: 2,
  },
  empty: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 48,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: 'font-semibold',
    fontSize: 16.5,
  },
  emptySubtitle: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
  },
});

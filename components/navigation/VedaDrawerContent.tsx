import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import {
  type DrawerContentComponentProps,
  DrawerContentScrollView,
} from 'expo-router/drawer';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export type RecentChatItem = {
  id: string;
  title: string;
  timestamp: string;
};

const RECENT_CHATS: RecentChatItem[] = [
  {
    id: 'chat-1',
    title: 'Prep for 7:00 AM meeting with Nyesom Wike',
    timestamp: 'Today',
  },
  {
    id: 'chat-2',
    title: 'Plan today’s deep work blocks',
    timestamp: 'Yesterday',
  },
  {
    id: 'chat-3',
    title: 'Weekly energy & focus insights',
    timestamp: 'Mon',
  },
  {
    id: 'chat-4',
    title: 'Product roadmap voice notes',
    timestamp: 'Nov 29',
  },
];

const NAV_ITEMS: {
  routeName: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    routeName: 'index',
    label: 'Home',
    icon: 'home-outline',
    activeIcon: 'home',
  },
  {
    routeName: 'schedules',
    label: 'Schedules',
    icon: 'calendar-outline',
    activeIcon: 'calendar',
  },
  {
    routeName: 'goals',
    label: 'Goals',
    icon: 'flag-outline',
    activeIcon: 'flag',
  },
  {
    routeName: 'insights',
    label: 'Insights',
    icon: 'bar-chart-outline',
    activeIcon: 'bar-chart',
  },
  {
    routeName: 'profile',
    label: 'Profile',
    icon: 'person-outline',
    activeIcon: 'person',
  },
];

export function VedaDrawerContent(props: DrawerContentComponentProps) {
  const { state, navigation } = props;
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();

  const activeRouteName = state.routes[state.index]?.name;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <DrawerContentScrollView
      {...props}
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={[
        styles.scrollContent,
        {
          paddingTop: insets.top + 12,
          paddingBottom: insets.bottom + 20,
        },
      ]}
    >
      {/* Primary Navigation Items (First Section) */}
      <View style={styles.navSection}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeRouteName === item.routeName;
          return (
            <Pressable
              key={item.routeName}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              onPress={() => {
                triggerHaptic();
                navigation.navigate(item.routeName);
              }}
              style={({ pressed }) => [
                styles.navItem,
                {
                  backgroundColor: isActive
                    ? colors.surface
                    : pressed
                      ? colors.surfaceMuted
                      : 'transparent',
                  borderColor: isActive ? colors.border : 'transparent',
                },
              ]}
            >
              <View
                style={[
                  styles.navIconWrap,
                  {
                    backgroundColor: isActive
                      ? colors.primary
                      : colors.surfaceMuted,
                  },
                ]}
              >
                <Ionicons
                  name={isActive ? item.activeIcon : item.icon}
                  size={18}
                  color={isActive ? colors.onPrimary : colors.textSecondary}
                />
              </View>
              <Text
                style={[
                  styles.navLabel,
                  {
                    color: isActive ? colors.text : colors.textSecondary,
                    fontFamily: isActive ? 'font-semibold' : 'font-medium',
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Divider */}
      <View style={[styles.divider, { backgroundColor: colors.divider }]} />

      {/* Recent Chats Section */}
      <View style={styles.chatsSection}>
        <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
          Recent chats
        </Text>

        <View style={styles.chatList}>
          {RECENT_CHATS.map((chat) => (
            <Pressable
              key={chat.id}
              accessibilityRole="button"
              onPress={() => {
                triggerHaptic();
                navigation.navigate('index');
                navigation.closeDrawer();
              }}
              style={({ pressed }) => [
                styles.chatItem,
                {
                  backgroundColor: pressed
                    ? colors.surfaceMuted
                    : 'transparent',
                },
              ]}
            >
              <Ionicons
                name="chatbubble-ellipses-outline"
                size={16}
                color={colors.textMuted}
              />
              <View style={styles.chatTextWrap}>
                <Text
                  style={[styles.chatTitle, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {chat.title}
                </Text>
                <Text style={[styles.chatTime, { color: colors.textMuted }]}>
                  {chat.timestamp}
                </Text>
              </View>
            </Pressable>
          ))}
        </View>
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 14,
  },
  navSection: {
    gap: 6,
  },
  navItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  navIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  navLabel: {
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  divider: {
    height: 1,
    marginVertical: 18,
    marginHorizontal: 6,
  },
  chatsSection: {
    gap: 10,
  },
  sectionHeader: {
    fontFamily: 'font-semibold',
    fontSize: 12.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    paddingHorizontal: 10,
  },
  chatList: {
    gap: 4,
  },
  chatItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 14,
  },
  chatTextWrap: {
    flex: 1,
    gap: 2,
  },
  chatTitle: {
    fontFamily: 'font-medium',
    fontSize: 14,
    letterSpacing: -0.1,
  },
  chatTime: {
    fontFamily: 'font-regular',
    fontSize: 11.5,
  },
});

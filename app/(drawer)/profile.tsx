import { useAuthActions } from '@convex-dev/auth/react';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from 'convex/react';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { HomeHeader } from '@/components/home/HomeHeader';
import { ThemeSelectorCard } from '@/components/profile/ThemeSelectorCard';
import { useColorScheme } from '@/components/useColorScheme';
import Colors, { Palette } from '@/constants/Colors';
import { api } from '@/convex/_generated/api';

type SettingsRowProps = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  valueText?: string;
  onPress?: () => void;
  toggleValue?: boolean;
  onToggleChange?: (val: boolean) => void;
  isLast?: boolean;
  destructive?: boolean;
};

function SettingsRow({
  icon,
  label,
  valueText,
  onPress,
  toggleValue,
  onToggleChange,
  isLast = false,
  destructive = false,
}: SettingsRowProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const isToggle = typeof toggleValue === 'boolean' && !!onToggleChange;

  const content = (
    <View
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
          styles.rowIconWrap,
          {
            backgroundColor: destructive
              ? 'rgba(200, 85, 69, 0.12)'
              : colors.surfaceMuted,
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={17}
          color={destructive ? colors.error : colors.textSecondary}
        />
      </View>

      <Text
        style={[
          styles.rowLabel,
          { color: destructive ? colors.error : colors.text },
        ]}
      >
        {label}
      </Text>

      {isToggle ? (
        <Switch
          value={toggleValue}
          onValueChange={(val) => {
            if (Platform.OS !== 'web') {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            }
            onToggleChange(val);
          }}
          trackColor={{ false: colors.surfaceMuted, true: colors.primary }}
          thumbColor={Palette.white}
        />
      ) : (
        <View style={styles.rowRight}>
          {!!valueText && (
            <Text style={[styles.rowValue, { color: colors.textMuted }]}>
              {valueText}
            </Text>
          )}
          <Ionicons
            name="chevron-forward"
            size={16}
            color={colors.textMuted}
          />
        </View>
      )}
    </View>
  );

  if (isToggle) {
    return content;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        if (Platform.OS !== 'web') {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onPress?.();
      }}
      style={({ pressed }) => ({ opacity: pressed ? 0.72 : 1 })}
    >
      {content}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();
  const { signOut } = useAuthActions();
  const user = useQuery(api.users.currentUser);

  const [voiceResponses, setVoiceResponses] = useState(true);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);
  const [pushNotifications, setPushNotifications] = useState(true);

  const displayName = user?.name ?? 'Veda User';
  const displayEmail = user?.email ?? 'Signed in';
  const planLabel = user?.plan === 'pro' ? 'Pro' : 'Free';
  const initials =
    displayName
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'V';

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <HomeHeader
        title="Profile"
        showBrandDot={false}
        onPressNotifications={() =>
          Alert.alert('Notifications', 'You have no new notifications.')
        }
      />

      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* User Profile Hero Card */}
        <View
          style={[
            styles.profileCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
            },
          ]}
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text style={[styles.avatarText, { color: colors.onPrimary }]}>
              {initials}
            </Text>
          </View>

          <View style={styles.profileInfo}>
            <View style={styles.nameRow}>
              <Text style={[styles.profileName, { color: colors.text }]}>
                {displayName}
              </Text>
              <View
                style={[
                  styles.proPill,
                  { backgroundColor: colors.secondaryContainer },
                ]}
              >
                <Text
                  style={[
                    styles.proText,
                    { color: colors.onSecondaryContainer },
                  ]}
                >
                  {planLabel}
                </Text>
              </View>
            </View>
            <Text
              style={[styles.profileEmail, { color: colors.textSecondary }]}
            >
              {displayEmail}
            </Text>
          </View>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Edit profile"
            onPress={() =>
              Alert.alert('Edit Profile', 'Profile editing coming soon.')
            }
            style={({ pressed }) => [
              styles.editBtn,
              {
                backgroundColor: colors.surfaceMuted,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons
              name="create-outline"
              size={17}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>

        {/* Featured Theme Settings */}
        <ThemeSelectorCard />

        {/* Assistant & Voice */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            Assistant & Voice
          </Text>
          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <SettingsRow
              icon="volume-high-outline"
              label="Voice responses"
              toggleValue={voiceResponses}
              onToggleChange={setVoiceResponses}
            />
            <SettingsRow
              icon="sparkles-outline"
              label="Daily briefing time"
              valueText="7:30 AM"
              onPress={() =>
                Alert.alert(
                  'Daily Briefing',
                  'Scheduled for 7:30 AM every morning.'
                )
              }
            />
            <SettingsRow
              icon="phone-portrait-outline"
              label="Haptic feedback"
              toggleValue={hapticsEnabled}
              onToggleChange={setHapticsEnabled}
              isLast
            />
          </View>
        </View>

        {/* Integrations & Notifications */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            Account & Integrations
          </Text>
          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <SettingsRow
              icon="link-outline"
              label="Connected accounts"
              valueText="5 active"
              onPress={() => router.push('/insights')}
            />
            <SettingsRow
              icon="calendar-outline"
              label="Calendar sync"
              valueText="Google"
              onPress={() => router.push('/schedules')}
            />
            <SettingsRow
              icon="notifications-outline"
              label="Push notifications"
              toggleValue={pushNotifications}
              onToggleChange={setPushNotifications}
              isLast
            />
          </View>
        </View>

        {/* Privacy & Support */}
        <View style={styles.section}>
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            Privacy & Support
          </Text>
          <View
            style={[
              styles.groupCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <SettingsRow
              icon="shield-checkmark-outline"
              label="Data & memory privacy"
              onPress={() =>
                Alert.alert(
                  'Privacy',
                  'Your memories and connected account tokens are encrypted.'
                )
              }
            />
            <SettingsRow
              icon="help-circle-outline"
              label="Help & feedback"
              onPress={() =>
                Alert.alert('Help & Feedback', 'Reach us at support@veda.app')
              }
            />
            <SettingsRow
              icon="log-out-outline"
              label="Sign out"
              destructive
              isLast
              onPress={() =>
                Alert.alert('Sign out', 'Are you sure you want to sign out?', [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Sign out',
                    style: 'destructive',
                    onPress: () => {
                      void signOut();
                    },
                  },
                ])
              }
            />
          </View>
        </View>

        <Text style={[styles.versionText, { color: colors.textMuted }]}>
          Veda · Version 1.0.0
        </Text>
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
  scrollContent: {
    paddingTop: 6,
    gap: 20,
  },
  profileCard: {
    marginHorizontal: 16,
    borderRadius: 24,
    borderWidth: 1,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 2,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: 'font-bold',
    fontSize: 20,
    letterSpacing: -0.3,
  },
  profileInfo: {
    flex: 1,
    gap: 3,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  profileName: {
    fontFamily: 'font-bold',
    fontSize: 18,
    letterSpacing: -0.3,
  },
  proPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  proText: {
    fontFamily: 'font-semibold',
    fontSize: 11,
  },
  profileEmail: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
  },
  editBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    paddingHorizontal: 16,
    gap: 8,
  },
  sectionLabel: {
    fontFamily: 'font-semibold',
    fontSize: 12.5,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    paddingHorizontal: 6,
  },
  groupCard: {
    borderRadius: 22,
    borderWidth: 1,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  rowIconWrap: {
    width: 32,
    height: 32,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    flex: 1,
    fontFamily: 'font-medium',
    fontSize: 15,
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowValue: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
  },
  versionText: {
    fontFamily: 'font-regular',
    fontSize: 12.5,
    textAlign: 'center',
    marginTop: 4,
  },
});

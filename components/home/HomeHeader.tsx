import Ionicons from "@expo/vector-icons/Ionicons";
import { DrawerActions } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useNavigation } from "expo-router";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";

import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";

type HomeHeaderProps = {
  title?: string;
  showBrandDot?: boolean;
  onPressSidebar?: () => void;
  onPressNotifications?: () => void;
  hasUnreadNotifications?: boolean;
};

export function HomeHeader({
  title = "xelma",
  showBrandDot = true,
  onPressSidebar,
  onPressNotifications,
  hasUnreadNotifications = true,
}: HomeHeaderProps) {
  const navigation = useNavigation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const triggerLightHaptic = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleOpenSidebar = () => {
    triggerLightHaptic();
    if (onPressSidebar) {
      onPressSidebar();
      return;
    }
    navigation.dispatch(DrawerActions.openDrawer());
  };

  return (
    <View style={styles.container}>
      <View style={styles.leftGroup}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Open sidebar"
          onPress={handleOpenSidebar}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.72 : 1,
            },
          ]}
        >
          <Ionicons name="menu-outline" size={22} color={colors.text} />
        </Pressable>

        <View style={styles.brandRow}>
          <Text style={[styles.brandName, { color: colors.text }]}>
            {title}
          </Text>
          {showBrandDot && (
            <View
              style={[styles.brandDot, { backgroundColor: colors.primary }]}
            />
          )}
        </View>
      </View>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Notifications"
        onPress={() => {
          triggerLightHaptic();
          onPressNotifications?.();
        }}
        style={({ pressed }) => [
          styles.iconButton,
          {
            backgroundColor: colors.secondary,
            borderColor: "transparent",
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Ionicons
          name="notifications-outline"
          size={20}
          color={colors.onSecondary}
        />
        {hasUnreadNotifications && (
          <View
            style={[
              styles.unreadDot,
              {
                backgroundColor: colors.primary,
                borderColor: colors.background,
              },
            ]}
          />
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  leftGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
  },
  brandName: {
    fontFamily: "font-bold",
    fontSize: 22,
    letterSpacing: -0.5,
  },
  brandDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 2,
  },
  unreadDot: {
    position: "absolute",
    top: 8,
    right: 9,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    borderWidth: 1.5,
  },
});

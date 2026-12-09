import Ionicons from "@expo/vector-icons/Ionicons";
import { DrawerActions } from "@react-navigation/native";
import * as Haptics from "expo-haptics";
import { useNavigation } from "expo-router";
import LottieView from "lottie-react-native";
import { useEffect, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";

const XELMA_BOT_SOURCE = require("../../assets/animations/xelma-bot.json");

type HomeHeaderProps = {
  title?: string;
  showBrandDot?: boolean;
  isChatting?: boolean;
  onPressSidebar?: () => void;
  onPressNotifications?: () => void;
  onPressNewChat?: () => void;
  hasUnreadNotifications?: boolean;
};

export function HomeHeader({
  title = "xelma",
  showBrandDot = true,
  isChatting = false,
  onPressSidebar,
  onPressNotifications,
  onPressNewChat,
  hasUnreadNotifications = true,
}: HomeHeaderProps) {
  const navigation = useNavigation();
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const botRef = useRef<LottieView>(null);
  const chatBotProgress = useSharedValue(isChatting ? 1 : 0);

  useEffect(() => {
    chatBotProgress.set(
      isChatting
        ? withSpring(1, { damping: 20, stiffness: 220, mass: 0.85 })
        : withTiming(0, { duration: 160 })
    );
  }, [isChatting, chatBotProgress]);

  const chatBotAnimatedStyle = useAnimatedStyle(() => ({
    opacity: chatBotProgress.get(),
    transform: [
      { translateY: (1 - chatBotProgress.get()) * 14 },
      { scale: 0.82 + chatBotProgress.get() * 0.18 },
    ],
  }));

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

        {!isChatting && (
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
        )}
      </View>

      {/* Center blinking Xelma bot while chatting */}
      {isChatting && (
        <Animated.View
          pointerEvents="box-none"
          style={[styles.centerBotSlot, chatBotAnimatedStyle]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Xelma assistant"
            onPress={() => {
              triggerLightHaptic();
              botRef.current?.play(60, 90);
            }}
            style={({ pressed }) => ({
              transform: [{ scale: pressed ? 0.92 : 1 }],
            })}
          >
            <LottieView
              ref={botRef}
              source={XELMA_BOT_SOURCE}
              autoPlay
              loop
              style={styles.headerBotLottie}
            />
          </Pressable>
        </Animated.View>
      )}

      {isChatting ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New chat"
          onPress={() => {
            triggerLightHaptic();
            onPressNewChat?.();
          }}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.76 : 1,
            },
          ]}
        >
          <Ionicons name="create-outline" size={20} color={colors.text} />
        </Pressable>
      ) : (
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
      )}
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
    position: "relative",
  },
  leftGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    zIndex: 2,
  },
  centerBotSlot: {
    position: "absolute",
    left: 0,
    right: 0,
    top: 4,
    bottom: 8,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  headerBotLottie: {
    width: 56,
    height: 56,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 2,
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

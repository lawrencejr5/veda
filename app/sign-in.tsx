import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import LottieView from "lottie-react-native";
import { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import { GoogleLogo } from "@/components/auth/GoogleLogo";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { useVedaAuth } from "@/hooks/useVedaAuth";

const XELMA_BOT_SOURCE = require("../assets/animations/xelma-bot.json");

export default function SignInScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();
  const {
    activeProvider,
    error,
    clearError,
    signInWithGoogle,
    signInWithApple,
  } = useVedaAuth();

  const lottieRef = useRef<LottieView>(null);
  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.set(
      withRepeat(
        withSequence(
          withTiming(-5, {
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0, {
            duration: 2400,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        false,
      ),
    );
  }, [floatY]);

  const botFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.get() }],
  }));

  const triggerLightHaptic = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const isBusy = activeProvider !== null;

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      {/* Minimal Brand Header */}
      <View style={styles.topBar}>
        <View style={styles.brandRow}>
          <Text style={[styles.brandName, { color: colors.text }]}>xelma</Text>
          <View
            style={[styles.brandDot, { backgroundColor: colors.primary }]}
          />
        </View>
      </View>

      {/* Center Editorial Hero */}
      <View style={styles.hero}>
        <Animated.View style={botFloatStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Veda assistant"
            onPress={() => {
              triggerLightHaptic();
              lottieRef.current?.play(60, 90);
            }}
            style={({ pressed }) => [
              styles.botWrap,
              { transform: [{ scale: pressed ? 0.95 : 1 }] },
            ]}
          >
            <LottieView
              ref={lottieRef}
              source={XELMA_BOT_SOURCE}
              autoPlay
              loop
              style={styles.lottie}
            />
          </Pressable>
        </Animated.View>

        <View style={styles.copyBlock}>
          <Text style={[styles.headline, { color: colors.text }]}>
            A calmer way{"\n"}to run your day.
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Schedules, goals, and inbox clarity — all in one place.
          </Text>
        </View>
      </View>

      {/* Bottom Sign-In Dock */}
      <View
        style={[
          styles.dock,
          { paddingBottom: Math.max(insets.bottom, 12) + 8 },
        ]}
      >
        {error !== null && (
          <View
            accessibilityRole="alert"
            style={[
              styles.errorBanner,
              {
                backgroundColor:
                  colorScheme === "dark"
                    ? "rgba(224, 115, 99, 0.14)"
                    : "rgba(200, 85, 69, 0.09)",
                borderColor: colors.error,
              },
            ]}
          >
            <Ionicons
              name="alert-circle-outline"
              size={18}
              color={colors.error}
              style={styles.errorIcon}
            />
            <Text style={[styles.errorText, { color: colors.error }]}>
              {error}
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Dismiss error"
              hitSlop={8}
              onPress={clearError}
            >
              <Ionicons name="close" size={16} color={colors.error} />
            </Pressable>
          </View>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Apple"
          disabled={isBusy}
          onPress={() => {
            triggerLightHaptic();
            void signInWithApple();
          }}
          style={({ pressed }) => [
            styles.authButton,
            {
              backgroundColor: colors.accent,
              opacity:
                isBusy && activeProvider !== "apple"
                  ? 0.55
                  : pressed
                    ? 0.88
                    : 1,
              transform: [{ scale: pressed ? 0.985 : 1 }],
            },
          ]}
        >
          {activeProvider === "apple" ? (
            <ActivityIndicator size="small" color={colors.onAccent} />
          ) : (
            <>
              <Ionicons name="logo-apple" size={20} color={colors.onAccent} />
              <Text style={[styles.authButtonText, { color: colors.onAccent }]}>
                Continue with Apple
              </Text>
            </>
          )}
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Continue with Google"
          disabled={isBusy}
          onPress={() => {
            triggerLightHaptic();
            void signInWithGoogle();
          }}
          style={({ pressed }) => [
            styles.authButton,
            styles.googleButton,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              shadowColor: colors.shadow,
              opacity:
                isBusy && activeProvider !== "google"
                  ? 0.55
                  : pressed
                    ? 0.88
                    : 1,
              transform: [{ scale: pressed ? 0.985 : 1 }],
            },
          ]}
        >
          {activeProvider === "google" ? (
            <ActivityIndicator size="small" color={colors.text} />
          ) : (
            <>
              <GoogleLogo size={20} />
              <Text style={[styles.authButtonText, { color: colors.text }]}>
                Continue with Google
              </Text>
            </>
          )}
        </Pressable>

        <Text style={[styles.footnote, { color: colors.textMuted }]}>
          Private by design. Sign in to sync across your devices.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  topBar: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 8,
    alignItems: "center",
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
  hero: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 28,
    gap: 18,
  },
  botWrap: {
    alignItems: "center",
    justifyContent: "center",
  },
  lottie: {
    width: 128,
    height: 128,
  },
  copyBlock: {
    alignItems: "center",
    gap: 10,
    maxWidth: 320,
  },
  headline: {
    fontFamily: "font-bold",
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -1,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "font-regular",
    fontSize: 15.5,
    lineHeight: 22,
    textAlign: "center",
  },
  dock: {
    paddingHorizontal: 20,
    paddingTop: 12,
    gap: 12,
  },
  errorBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  errorIcon: {
    marginTop: 1,
  },
  errorText: {
    flex: 1,
    fontFamily: "font-medium",
    fontSize: 13.5,
    lineHeight: 19,
  },
  authButton: {
    height: 54,
    borderRadius: 27,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  googleButton: {
    borderWidth: 1,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 1,
    shadowRadius: 10,
    elevation: 2,
  },
  authButtonText: {
    fontFamily: "font-semibold",
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  footnote: {
    fontFamily: "font-regular",
    fontSize: 12.5,
    textAlign: "center",
    marginTop: 4,
  },
});

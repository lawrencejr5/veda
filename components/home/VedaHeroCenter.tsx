import * as Haptics from "expo-haptics";
import LottieView from "lottie-react-native";
import { useEffect, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  type SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import {
  SuggestionCards,
  type SuggestionItem,
} from "@/components/home/SuggestionCards";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";

const XELMA_BOT_SOURCE = require("../../assets/animations/xelma-bot.json");

type VedaHeroCenterProps = {
  expandProgress: SharedValue<number>;
  isTrayExpanded: boolean;
  onSelectSuggestion: (suggestion: SuggestionItem) => void;
};

export function VedaHeroCenter({
  expandProgress,
  isTrayExpanded,
  onSelectSuggestion,
}: VedaHeroCenterProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const lottieRef = useRef<LottieView>(null);
  const floatY = useSharedValue(0);

  useEffect(() => {
    floatY.set(
      withRepeat(
        withSequence(
          withTiming(-5, {
            duration: 2200,
            easing: Easing.inOut(Easing.sin),
          }),
          withTiming(0, {
            duration: 2200,
            easing: Easing.inOut(Easing.sin),
          }),
        ),
        -1,
        false,
      ),
    );
  }, [floatY]);

  const handlePressBot = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    lottieRef.current?.play(60, 90);
  };

  const heroAnimatedStyle = useAnimatedStyle(() => {
    const progress = expandProgress.get();
    return {
      opacity: interpolate(progress, [0, 0.7], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          scale: interpolate(progress, [0, 1], [1, 0.92], Extrapolation.CLAMP),
        },
        {
          translateY: interpolate(
            progress,
            [0, 1],
            [0, -18],
            Extrapolation.CLAMP,
          ),
        },
      ],
    };
  });

  const floatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.get() }],
  }));

  return (
    <Animated.View
      pointerEvents={isTrayExpanded ? "none" : "box-none"}
      style={[styles.centerWrap, heroAnimatedStyle]}
    >
      {/* Floating Animated Blinking-Eye Bot */}
      <Animated.View style={floatStyle}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Veda assistant"
          onPress={handlePressBot}
          style={({ pressed }) => [
            styles.botButton,
            {
              transform: [{ scale: pressed ? 0.94 : 1 }],
            },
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

      {/* Centered Minimal Greeting */}
      <View style={styles.greetingBlock}>
        <Text style={[styles.greetingName, { color: colors.textSecondary }]}>
          Hey Lawrencejr
        </Text>
        <Text style={[styles.greetingHeadline, { color: colors.text }]}>
          What can I help you{"\n"}with today?
        </Text>
      </View>

      {/* Minimal Suggestion Pills */}
      <SuggestionCards onSelectSuggestion={onSelectSuggestion} />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  centerWrap: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: 12,
    gap: 14,
  },
  botButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  lottie: {
    width: 136,
    height: 136,
  },
  greetingBlock: {
    alignItems: "center",
    paddingHorizontal: 28,
    gap: 6,
  },
  greetingName: {
    fontFamily: "font-medium",
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  greetingHeadline: {
    fontFamily: "font-bold",
    fontSize: 29,
    lineHeight: 35,
    letterSpacing: -0.8,
    textAlign: "center",
  },
});

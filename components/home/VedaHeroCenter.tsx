import * as Haptics from "expo-haptics";
import LottieView from "lottie-react-native";
import { useEffect, useRef } from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  type DerivedValue,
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

const CONTENT_GAP = 14;

type VedaHeroCenterProps = {
  userName?: string;
  expandProgress: SharedValue<number>;
  /** 0 → keyboard closed, 1 → keyboard fully open (driven by the real keyboard). */
  keyboardProgress: DerivedValue<number>;
  isTrayExpanded: boolean;
  isKeyboardOpen: boolean;
  onSelectSuggestion: (suggestion: SuggestionItem) => void;
};

export function VedaHeroCenter({
  userName,
  expandProgress,
  keyboardProgress,
  isTrayExpanded,
  isKeyboardOpen,
  onSelectSuggestion,
}: VedaHeroCenterProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const lottieRef = useRef<LottieView>(null);
  const floatY = useSharedValue(0);
  const pillsHeight = useSharedValue(0);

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

  // Tray expansion: fade/scale the whole hero away.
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

  // Keeps the visible content (bot + greeting) perfectly centered once the
  // suggestion pills fade away, using only transforms (no layout changes).
  const heroGroupStyle = useAnimatedStyle(() => {
    const kb = keyboardProgress.get();
    return {
      transform: [
        { translateY: ((pillsHeight.get() + CONTENT_GAP) / 2) * kb },
      ],
    };
  });

  const botFloatStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: floatY.get() }],
  }));

  const pillsAnimatedStyle = useAnimatedStyle(() => {
    const kb = keyboardProgress.get();
    return {
      opacity: interpolate(kb, [0, 0.65], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(kb, [0, 1], [0, 22], Extrapolation.CLAMP),
        },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents={isTrayExpanded ? "none" : "box-none"}
      style={[styles.centerWrap, heroAnimatedStyle]}
    >
      <Animated.View style={[styles.heroGroup, heroGroupStyle]}>
        {/* Floating Animated Blinking-Eye Bot */}
        <Animated.View style={botFloatStyle}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Veda assistant"
            onPress={handlePressBot}
            style={({ pressed }) => [
              styles.botButton,
              { transform: [{ scale: pressed ? 0.94 : 1 }] },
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

        {/* Centered Greeting */}
        <View style={styles.greetingBlock}>
          <Text style={[styles.greetingName, { color: colors.textSecondary }]}>
            {userName ? `Hey ${userName}` : "Hey there"}
          </Text>
          <Text style={[styles.greetingHeadline, { color: colors.text }]}>
            What can I help you{"\n"}with today?
          </Text>
        </View>
      </Animated.View>

      {/* Suggestion Pills (slide + fade out as the keyboard rises) */}
      <Animated.View
        pointerEvents={isKeyboardOpen ? "none" : "auto"}
        onLayout={(event) =>
          pillsHeight.set(event.nativeEvent.layout.height)
        }
        style={[styles.pillsWrap, pillsAnimatedStyle]}
      >
        <SuggestionCards onSelectSuggestion={onSelectSuggestion} />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  centerWrap: {
    flex: 1,
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    gap: CONTENT_GAP,
  },
  heroGroup: {
    width: "100%",
    alignItems: "center",
    gap: 10,
  },
  botButton: {
    alignItems: "center",
    justifyContent: "center",
  },
  lottie: {
    width: 130,
    height: 130,
  },
  greetingBlock: {
    width: "100%",
    alignItems: "center",
    paddingHorizontal: 28,
    gap: 6,
  },
  greetingName: {
    width: "100%",
    fontFamily: "font-medium",
    fontSize: 15.5,
    letterSpacing: -0.2,
    textAlign: "center",
  },
  greetingHeadline: {
    width: "100%",
    fontFamily: "font-bold",
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.8,
    textAlign: "center",
  },
  pillsWrap: {
    width: "100%",
  },
});

import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import {
  Platform,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import type { Id } from "@/convex/_generated/dataModel";
import { copyTextToClipboard } from "@/lib/clipboard";

export type BubbleAnchorRect = {
  x: number;
  y: number;
  width: number;
  height: number;
};

export type ChatBubbleMenuTarget = {
  chatId: Id<"chats">;
  content: string;
  canUndo: boolean;
  rect: BubbleAnchorRect;
};

type ChatBubbleFloatingMenuProps = {
  target: ChatBubbleMenuTarget | null;
  onClose: () => void;
  onUndo: (userChatId: Id<"chats">, content: string) => void;
};

const MENU_HEIGHT = 44;
const MENU_GAP = 8;

export function ChatBubbleFloatingMenu({
  target,
  onClose,
  onUndo,
}: ChatBubbleFloatingMenuProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  if (!target) return null;

  const { rect, canUndo, chatId, content } = target;
  const rightOffset = Math.max(18, screenWidth - (rect.x + rect.width));

  // Prefer placing the floating pill directly below the held bubble;
  // flip directly above only if it would collide with the bottom safe area / input dock.
  const bottomBoundary = screenHeight - Math.max(insets.bottom, 16) - 84;
  const belowTop = rect.y + rect.height + MENU_GAP;
  const aboveTop = Math.max(insets.top + 12, rect.y - MENU_HEIGHT - MENU_GAP);
  const pillTop =
    belowTop + MENU_HEIGHT <= bottomBoundary ? belowTop : aboveTop;

  const triggerLightHaptic = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <View style={styles.overlayRoot} pointerEvents="box-none">
      {/* Subtle dimmed backdrop — tap anywhere outside to dismiss */}
      <Animated.View
        entering={FadeIn.duration(140)}
        exiting={FadeOut.duration(120)}
        style={[
          styles.backdrop,
          {
            backgroundColor:
              colorScheme === "dark"
                ? "rgba(0, 0, 0, 0.48)"
                : "rgba(30, 29, 27, 0.24)",
          },
        ]}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Dismiss message actions"
          style={styles.fill}
          onPress={onClose}
        />
      </Animated.View>

      {/* Elevated replica of the held user bubble so it pops above the dim layer */}
      <View
        pointerEvents="none"
        style={[
          styles.bubbleHighlight,
          {
            top: rect.y,
            left: rect.x,
            width: rect.width,
            minHeight: rect.height,
            backgroundColor: colors.surfaceMuted,
            shadowColor: colors.shadow,
          },
        ]}
      >
        <Text style={[styles.bubbleText, { color: colors.text }]}>
          {content}
        </Text>
      </View>

      {/* Compact horizontal floating pill below the bubble */}
      <Animated.View
        entering={FadeIn.duration(120)}
        exiting={FadeOut.duration(100)}
        style={[
          styles.floatingPill,
          {
            top: pillTop,
            right: rightOffset,
            backgroundColor: colors.surfaceElevated,
            borderColor: colors.border,
            shadowColor: colors.shadow,
          },
        ]}
      >
        {canUndo && (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Undo message"
              onPress={() => {
                triggerLightHaptic();
                onClose();
                onUndo(chatId, content);
              }}
              style={({ pressed }) => [
                styles.pillAction,
                {
                  backgroundColor: pressed
                    ? colors.surfaceMuted
                    : "transparent",
                },
              ]}
            >
              <Ionicons
                name="arrow-undo-outline"
                size={16}
                color={colors.primary}
              />
              <Text style={[styles.pillLabel, { color: colors.text }]}>
                Undo
              </Text>
            </Pressable>

            <View
              style={[styles.pillDivider, { backgroundColor: colors.border }]}
            />
          </>
        )}

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Copy message"
          onPress={() => {
            triggerLightHaptic();
            void copyTextToClipboard(content);
            onClose();
          }}
          style={({ pressed }) => [
            styles.pillAction,
            {
              backgroundColor: pressed ? colors.surfaceMuted : "transparent",
            },
          ]}
        >
          <Ionicons name="copy-outline" size={16} color={colors.text} />
          <Text style={[styles.pillLabel, { color: colors.text }]}>Copy</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlayRoot: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 100,
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  fill: {
    flex: 1,
  },
  bubbleHighlight: {
    position: "absolute",
    borderRadius: 22,
    borderBottomRightRadius: 6,
    paddingHorizontal: 15,
    paddingVertical: 11,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 8,
  },
  bubbleText: {
    fontFamily: "font-regular",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  floatingPill: {
    position: "absolute",
    height: MENU_HEIGHT,
    flexDirection: "row",
    alignItems: "center",
    borderRadius: 999,
    borderWidth: 1,
    paddingHorizontal: 5,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 1,
    shadowRadius: 20,
    elevation: 10,
  },
  pillAction: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    height: 34,
    paddingHorizontal: 13,
    borderRadius: 999,
  },
  pillLabel: {
    fontFamily: "font-semibold",
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  pillDivider: {
    width: 1,
    height: 18,
    marginHorizontal: 2,
  },
});

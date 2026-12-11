import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import LottieView from "lottie-react-native";
import {
  type ComponentRef,
  Fragment,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { type BubbleAnchorRect } from "@/components/chat/ChatBubbleFloatingMenu";
import { ChatGoalCard } from "@/components/chat/ChatGoalCard";
import {
  ChatSourcesPill,
  type ChatSource,
} from "@/components/chat/ChatSourcesSheet";
import { type GoalItem } from "@/components/goals/goalsData";
import { useColorScheme } from "@/components/useColorScheme";
import Colors, { type ThemeColors } from "@/constants/Colors";
import type { Doc, Id } from "@/convex/_generated/dataModel";
import { useSmoothStreamingText } from "@/hooks/useSmoothStreamingText";
import { copyTextToClipboard } from "@/lib/clipboard";

const LOADING_JAB_SOURCE = require("../../assets/loading/loading-jab.json");
const APP_ICON_SOURCE = require("../../assets/images/icon.png");

export type ChatFeedbackValue = "like" | "dislike" | null;

type ChatMessageBubbleProps = {
  message: Doc<"chats">;
  onRetry?: (assistantChatId: Id<"chats">) => void;
  onPressSources?: (sources: ChatSource[]) => void;
  onFeedback?: (
    assistantChatId: Id<"chats">,
    feedback: ChatFeedbackValue,
  ) => void;
  onEditGoal?: (goal: GoalItem) => void;
  onLongPressUserMessage?: (
    message: Doc<"chats">,
    rect: BubbleAnchorRect,
  ) => void;
};

type InlineToken =
  | { type: "text"; value: string }
  | { type: "bold"; value: string }
  | { type: "code"; value: string };

type LottieColorFilter = { keypath: string; color: string };

function parseInlineTokens(line: string): InlineToken[] {
  const tokens: InlineToken[] = [];
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(line)) !== null) {
    if (match.index > lastIndex) {
      tokens.push({ type: "text", value: line.slice(lastIndex, match.index) });
    }
    const raw = match[0];
    if (raw.startsWith("**") && raw.endsWith("**")) {
      tokens.push({ type: "bold", value: raw.slice(2, -2) });
    } else if (raw.startsWith("`") && raw.endsWith("`")) {
      tokens.push({ type: "code", value: raw.slice(1, -1) });
    }
    lastIndex = match.index + raw.length;
  }

  if (lastIndex < line.length) {
    tokens.push({ type: "text", value: line.slice(lastIndex) });
  }

  return tokens;
}

function InlineText({
  text,
  colors,
  baseColor,
}: {
  text: string;
  colors: ThemeColors;
  baseColor: string;
}) {
  const tokens = useMemo(() => parseInlineTokens(text), [text]);

  return (
    <>
      {tokens.map((token, idx) => {
        if (token.type === "bold") {
          return (
            <Text key={idx} style={[styles.boldText, { color: baseColor }]}>
              {token.value}
            </Text>
          );
        }
        if (token.type === "code") {
          return (
            <Text
              key={idx}
              style={[
                styles.inlineCode,
                {
                  color: colors.primary,
                  backgroundColor: colors.surfaceMuted,
                },
              ]}
            >
              {` ${token.value} `}
            </Text>
          );
        }
        return <Fragment key={idx}>{token.value}</Fragment>;
      })}
    </>
  );
}

function InlineStreamingIndicator({
  colorFilters,
}: {
  colorFilters: LottieColorFilter[];
}) {
  return (
    <View style={styles.inlineLottieWrap}>
      <LottieView
        source={LOADING_JAB_SOURCE}
        autoPlay
        loop
        colorFilters={colorFilters}
        style={styles.inlineLottie}
      />
    </View>
  );
}

function PulsingStatusIndicator({
  label,
  color,
  colorFilters,
}: {
  label: string;
  color: string;
  colorFilters: LottieColorFilter[];
}) {
  const pulse = useSharedValue(1);

  useEffect(() => {
    pulse.set(
      withRepeat(
        withTiming(0.35, {
          duration: 780,
          easing: Easing.inOut(Easing.ease),
        }),
        -1,
        true,
      ),
    );
    return () => {
      cancelAnimation(pulse);
    };
  }, [pulse]);

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: pulse.get(),
  }));

  return (
    <View style={styles.searchingRow}>
      <Animated.Text
        style={[styles.searchingText, { color }, textAnimatedStyle]}
      >
        {label}
      </Animated.Text>
      <LottieView
        source={LOADING_JAB_SOURCE}
        autoPlay
        loop
        colorFilters={colorFilters}
        style={styles.searchingLottie}
      />
    </View>
  );
}

function FormattedAssistantText({
  content,
  colors,
  isStreaming,
  lottieColorFilters,
}: {
  content: string;
  colors: ThemeColors;
  isStreaming: boolean;
  lottieColorFilters: LottieColorFilter[];
}) {
  const { blocks, lastNonEmptyIndex } = useMemo(() => {
    const rawLines = content
      .replace(/\r\n/g, "\n")
      .split("\n")
      .map((line) => line.trimEnd());

    // Trim trailing blank lines while streaming so the inline spinner always
    // sits directly after the last visible text.
    let lastIdx = rawLines.length - 1;
    while (lastIdx >= 0 && rawLines[lastIdx].trim().length === 0) {
      lastIdx--;
    }

    return {
      blocks: lastIdx >= 0 ? rawLines.slice(0, lastIdx + 1) : [],
      lastNonEmptyIndex: lastIdx,
    };
  }, [content]);

  return (
    <View style={styles.formattedWrap}>
      {blocks.map((line, index) => {
        const trimmed = line.trim();
        if (trimmed.length === 0) {
          return <View key={index} style={styles.paragraphSpacer} />;
        }

        const showInlineSpinner = isStreaming && index === lastNonEmptyIndex;

        // Heading (#, ##, ###)
        const headingMatch = trimmed.match(/^#{1,3}\s+(.+)$/);
        if (headingMatch) {
          return (
            <Text
              key={index}
              selectable
              style={[styles.headingText, { color: colors.text }]}
            >
              <InlineText
                text={headingMatch[1]}
                colors={colors}
                baseColor={colors.text}
              />
              {showInlineSpinner && (
                <InlineStreamingIndicator colorFilters={lottieColorFilters} />
              )}
            </Text>
          );
        }

        // Bullet list (- , * , • )
        const bulletMatch = trimmed.match(/^(?:[-*•])\s+(.+)$/);
        if (bulletMatch) {
          return (
            <View key={index} style={styles.listRow}>
              <View
                style={[styles.bulletDot, { backgroundColor: colors.primary }]}
              />
              <Text
                selectable
                style={[
                  styles.assistantText,
                  styles.flexText,
                  { color: colors.text },
                ]}
              >
                <InlineText
                  text={bulletMatch[1]}
                  colors={colors}
                  baseColor={colors.text}
                />
                {showInlineSpinner && (
                  <InlineStreamingIndicator colorFilters={lottieColorFilters} />
                )}
              </Text>
            </View>
          );
        }

        // Numbered list (1. , 2. )
        const numMatch = trimmed.match(/^(\d+\.)\s+(.+)$/);
        if (numMatch) {
          return (
            <View key={index} style={styles.listRow}>
              <Text style={[styles.listNumber, { color: colors.primary }]}>
                {numMatch[1]}
              </Text>
              <Text
                selectable
                style={[
                  styles.assistantText,
                  styles.flexText,
                  { color: colors.text },
                ]}
              >
                <InlineText
                  text={numMatch[2]}
                  colors={colors}
                  baseColor={colors.text}
                />
                {showInlineSpinner && (
                  <InlineStreamingIndicator colorFilters={lottieColorFilters} />
                )}
              </Text>
            </View>
          );
        }

        return (
          <Text
            key={index}
            selectable
            style={[styles.assistantText, { color: colors.text }]}
          >
            <InlineText
              text={trimmed}
              colors={colors}
              baseColor={colors.text}
            />
            {showInlineSpinner && (
              <InlineStreamingIndicator colorFilters={lottieColorFilters} />
            )}
          </Text>
        );
      })}
    </View>
  );
}

export function ChatMessageBubble({
  message,
  onRetry,
  onPressSources,
  onFeedback,
  onEditGoal,
  onLongPressUserMessage,
}: ChatMessageBubbleProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const userBubbleRef = useRef<ComponentRef<typeof View>>(null);
  const { displayedText, isRevealing } = useSmoothStreamingText(
    message.role === "assistant" ? message.content : "",
    message.status,
  );

  useEffect(() => {
    return () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const triggerLightHaptic = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleCopy = async () => {
    const ok = await copyTextToClipboard(message.content);
    if (!ok) return;
    triggerLightHaptic();
    setCopied(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1600);
  };

  const handleToggleFeedback = (value: "like" | "dislike") => {
    if (!onFeedback) return;
    triggerLightHaptic();
    const next: ChatFeedbackValue = message.feedback === value ? null : value;
    onFeedback(message._id, next);
  };

  const lottieColorFilters = useMemo<LottieColorFilter[]>(
    () => [
      { keypath: "loop-jab", color: colors.primary },
      { keypath: "element-1", color: colors.primary },
      { keypath: "Element-2", color: colors.primary },
      { keypath: "Element-3", color: colors.primary },
      { keypath: "Vector 4", color: colors.primary },
      { keypath: ".primary", color: colors.primary },
    ],
    [colors.primary],
  );

  if (message.role === "user") {
    return (
      <View style={styles.userRow}>
        <View ref={userBubbleRef} collapsable={false}>
          <Pressable
            delayLongPress={280}
            onLongPress={() => {
              if (!onLongPressUserMessage) return;
              if (Platform.OS !== "web") {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
              }
              userBubbleRef.current?.measureInWindow((x, y, width, height) => {
                if (width > 0 && height > 0) {
                  onLongPressUserMessage(message, { x, y, width, height });
                }
              });
            }}
            style={({ pressed }) => [
              styles.userBubble,
              {
                backgroundColor: colors.surfaceMuted,
                shadowColor: colors.shadow,
                opacity: pressed && onLongPressUserMessage ? 0.85 : 1,
                transform: [
                  { scale: pressed && onLongPressUserMessage ? 0.98 : 1 },
                ],
              },
            ]}
          >
            <Text style={[styles.userText, { color: colors.text }]}>
              {message.content}
            </Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const isSearching = message.status === "searching";
  const isPlanningGoal = message.status === "planning_goal";
  const isUpdatingSchedule = message.status === "updating_schedule";
  const isStopped = message.status === "stopped";
  const isError = message.status === "error";
  const hasContent = displayedText.trim().length > 0;
  const isLoading =
    message.status === "pending" ||
    isSearching ||
    isPlanningGoal ||
    isUpdatingSchedule ||
    (message.status === "streaming" && !hasContent);
  const isActivelyStreaming =
    (message.status === "streaming" && hasContent) || isRevealing;

  // Before any response text arrives, show the loading animation (no header).
  // When searching the web, planning a goal, or updating schedules, show a pulsing
  // status label followed by a text-sized loading animation.
  if (isLoading) {
    return (
      <View style={styles.assistantSection}>
        {isSearching || isPlanningGoal || isUpdatingSchedule ? (
          <PulsingStatusIndicator
            label={
              isUpdatingSchedule
                ? "Updating your schedule"
                : isPlanningGoal
                  ? "Updating your goals"
                  : "Searching the web"
            }
            color={colors.textSecondary}
            colorFilters={lottieColorFilters}
          />
        ) : (
          <View style={styles.loadingWrap}>
            <LottieView
              source={LOADING_JAB_SOURCE}
              autoPlay
              loop
              colorFilters={lottieColorFilters}
              style={styles.loadingLottie}
            />
          </View>
        )}
      </View>
    );
  }

  return (
    <View style={styles.assistantSection}>
      {/* Assistant Header with App Icon — shown once response starts */}
      <View style={styles.assistantHeader}>
        <Image
          source={APP_ICON_SOURCE}
          resizeMode="contain"
          style={styles.assistantIcon}
          accessibilityLabel="Xelma"
        />
        <Text style={[styles.assistantLabel, { color: colors.textSecondary }]}>
          Xelma
        </Text>
      </View>

      {isError ? (
        <View style={styles.errorWrap}>
          <View style={styles.errorHeader}>
            <Ionicons
              name="alert-circle-outline"
              size={16}
              color={colors.error}
            />
            <Text style={[styles.errorText, { color: colors.error }]}>
              {message.errorMessage ??
                "Xelma couldn’t respond right now. Please try again."}
            </Text>
          </View>

          {onRetry && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Retry response"
              onPress={() => {
                if (Platform.OS !== "web") {
                  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                }
                onRetry(message._id);
              }}
              style={({ pressed }) => [
                styles.retryPill,
                {
                  backgroundColor: colors.surfaceMuted,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}
            >
              <Ionicons name="refresh-outline" size={14} color={colors.text} />
              <Text style={[styles.retryText, { color: colors.text }]}>
                Retry
              </Text>
            </Pressable>
          )}
        </View>
      ) : (
        <>
          {hasContent && (
            <FormattedAssistantText
              content={displayedText}
              colors={colors}
              isStreaming={isActivelyStreaming}
              lottieColorFilters={lottieColorFilters}
            />
          )}
          {!isActivelyStreaming && message.relatedGoalId && (
            <ChatGoalCard
              goalId={message.relatedGoalId}
              action={message.goalAction}
              onEdit={onEditGoal}
            />
          )}
          {isStopped && (
            <View style={styles.stoppedNoteRow}>
              <Ionicons
                name="stop-circle-outline"
                size={14}
                color={colors.textMuted}
              />
              <Text
                style={[styles.stoppedNoteText, { color: colors.textMuted }]}
              >
                Generation stopped
              </Text>
            </View>
          )}
          {!isActivelyStreaming && hasContent && (
            <View style={styles.assistantFooter}>
              <View style={styles.footerLeft}>
                {message.scheduleUpdated && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Schedule updated. View in Schedules"
                    onPress={() => {
                      triggerLightHaptic();
                      router.navigate({
                        pathname: "/(drawer)/schedules",
                        params: message.scheduleDateKey
                          ? { dateKey: message.scheduleDateKey }
                          : {},
                      });
                    }}
                    style={({ pressed }) => [
                      styles.scheduleUpdatedPill,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        opacity: pressed ? 0.78 : 1,
                        transform: [{ scale: pressed ? 0.97 : 1 }],
                      },
                    ]}
                  >
                    <Ionicons
                      name="calendar-outline"
                      size={13.5}
                      color={colors.secondary}
                    />
                    <Text
                      style={[
                        styles.scheduleUpdatedText,
                        { color: colors.textSecondary },
                      ]}
                    >
                      Schedule updated
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={12}
                      color={colors.textMuted}
                    />
                  </Pressable>
                )}
                {message.sources && message.sources.length > 0 && (
                  <ChatSourcesPill
                    sources={message.sources}
                    onPress={() => onPressSources?.(message.sources!)}
                  />
                )}
              </View>

              <View style={styles.footerActions}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    message.feedback === "like"
                      ? "Remove like"
                      : "Like response"
                  }
                  accessibilityState={{
                    selected: message.feedback === "like",
                  }}
                  hitSlop={4}
                  onPress={() => handleToggleFeedback("like")}
                  style={({ pressed }) => [
                    styles.actionButton,
                    message.feedback === "like" && {
                      backgroundColor: colors.surfaceMuted,
                    },
                    {
                      opacity: pressed ? 0.7 : 1,
                      transform: [{ scale: pressed ? 0.92 : 1 }],
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      message.feedback === "like"
                        ? "thumbs-up"
                        : "thumbs-up-outline"
                    }
                    size={16}
                    color={
                      message.feedback === "like"
                        ? colors.accent
                        : colors.textMuted
                    }
                  />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    message.feedback === "dislike"
                      ? "Remove dislike"
                      : "Dislike response"
                  }
                  accessibilityState={{
                    selected: message.feedback === "dislike",
                  }}
                  hitSlop={4}
                  onPress={() => handleToggleFeedback("dislike")}
                  style={({ pressed }) => [
                    styles.actionButton,
                    message.feedback === "dislike" && {
                      backgroundColor: colors.surfaceMuted,
                    },
                    {
                      opacity: pressed ? 0.7 : 1,
                      transform: [{ scale: pressed ? 0.92 : 1 }],
                    },
                  ]}
                >
                  <Ionicons
                    name={
                      message.feedback === "dislike"
                        ? "thumbs-down"
                        : "thumbs-down-outline"
                    }
                    size={16}
                    color={
                      message.feedback === "dislike"
                        ? colors.accent
                        : colors.textMuted
                    }
                  />
                </Pressable>

                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    copied ? "Copied to clipboard" : "Copy response"
                  }
                  hitSlop={4}
                  onPress={() => void handleCopy()}
                  style={({ pressed }) => [
                    styles.actionButton,
                    copied && { backgroundColor: colors.surfaceMuted },
                    {
                      opacity: pressed ? 0.7 : 1,
                      transform: [{ scale: pressed ? 0.92 : 1 }],
                    },
                  ]}
                >
                  <Ionicons
                    name={copied ? "checkmark" : "copy-outline"}
                    size={16}
                    color={copied ? colors.success : colors.textMuted}
                  />
                </Pressable>
              </View>
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  userRow: {
    width: "100%",
    alignItems: "flex-end",
    paddingHorizontal: 18,
  },
  userBubble: {
    maxWidth: "80%",
    borderRadius: 22,
    borderBottomRightRadius: 6,
    paddingHorizontal: 15,
    paddingVertical: 11,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 8,
    elevation: 2,
  },
  userText: {
    fontFamily: "font-regular",
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  assistantSection: {
    width: "100%",
    paddingHorizontal: 20,
    gap: 8,
  },
  assistantHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  assistantIcon: {
    width: 22,
    height: 22,
  },
  assistantLabel: {
    fontFamily: "font-semibold",
    fontSize: 13.5,
    letterSpacing: -0.1,
  },
  loadingWrap: {
    paddingVertical: 2,
    alignItems: "flex-start",
  },
  loadingLottie: {
    width: 34,
    height: 34,
  },
  searchingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 4,
  },
  searchingText: {
    fontFamily: "font-medium",
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: -0.1,
  },
  searchingLottie: {
    width: 18,
    height: 18,
  },
  inlineLottieWrap: {
    width: 24,
    height: 18,
    paddingLeft: 6,
    alignItems: "center",
    justifyContent: "center",
  },
  inlineLottie: {
    width: 18,
    height: 18,
  },
  formattedWrap: {
    width: "100%",
    gap: 6,
  },
  paragraphSpacer: {
    height: 4,
  },
  headingText: {
    fontFamily: "font-semibold",
    fontSize: 16,
    lineHeight: 23,
    letterSpacing: -0.2,
    marginTop: 2,
  },
  assistantText: {
    fontFamily: "font-regular",
    fontSize: 15.5,
    lineHeight: 23.5,
    letterSpacing: -0.1,
  },
  flexText: {
    flex: 1,
  },
  boldText: {
    fontFamily: "font-semibold",
  },
  inlineCode: {
    fontFamily: "font-medium",
    fontSize: 13.5,
    borderRadius: 6,
  },
  listRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    paddingLeft: 2,
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginTop: 9.5,
  },
  listNumber: {
    fontFamily: "font-semibold",
    fontSize: 14.5,
    lineHeight: 23.5,
    minWidth: 18,
  },
  errorWrap: {
    gap: 10,
  },
  errorHeader: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
  },
  errorText: {
    flex: 1,
    fontFamily: "font-medium",
    fontSize: 14,
    lineHeight: 20,
  },
  retryPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
  },
  retryText: {
    fontFamily: "font-semibold",
    fontSize: 13,
  },
  stoppedNoteRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 2,
  },
  stoppedNoteText: {
    fontFamily: "font-medium",
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
  assistantFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 6,
    gap: 12,
  },
  footerLeft: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    alignItems: "center",
    gap: 8,
  },
  scheduleUpdatedPill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  scheduleUpdatedText: {
    fontFamily: "font-medium",
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
  footerActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  actionButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
});

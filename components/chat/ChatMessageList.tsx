import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, Platform, Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeOut } from "react-native-reanimated";

import { type BubbleAnchorRect } from "@/components/chat/ChatBubbleFloatingMenu";
import {
  ChatMessageBubble,
  type ChatFeedbackValue,
} from "@/components/chat/ChatMessageBubble";
import {
  ChatSourcesSheet,
  type ChatSource,
  type ChatSourcesSheetRef,
} from "@/components/chat/ChatSourcesSheet";
import {
  GoalEditorSheet,
  type GoalEditorSheetRef,
} from "@/components/goals/GoalEditorSheet";
import { type GoalItem } from "@/components/goals/goalsData";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import type { Doc, Id } from "@/convex/_generated/dataModel";

type ChatMessageListProps = {
  sessionId?: Id<"sessions"> | null;
  messages: Doc<"chats">[];
  onRetry?: (assistantChatId: Id<"chats">) => void;
  onFeedback?: (assistantChatId: Id<"chats">, feedback: ChatFeedbackValue) => void;
  onLongPressUserMessage?: (
    message: Doc<"chats">,
    rect: BubbleAnchorRect,
    canUndo: boolean
  ) => void;
  onDismissKeyboard?: () => void;
  bottomPadding?: number;
  keyboardInset?: number;
  isKeyboardOpen?: boolean;
  isInputFocused?: boolean;
  /** Keep generous space below the latest sent message so it glides to the top (~75%+) of the viewport. */
  anchorLatestTurn?: boolean;
  /** Increment whenever the user sends a new message to force scroll-to-end. */
  scrollToEndTrigger?: number;
};

const SEPARATOR_HEIGHT = 18;
const DEFAULT_USER_BUBBLE_HEIGHT = 48;
const DEFAULT_ASSISTANT_LOADING_HEIGHT = 38;

export function ChatMessageList({
  sessionId = null,
  messages,
  onRetry,
  onFeedback,
  onLongPressUserMessage,
  onDismissKeyboard,
  bottomPadding = 24,
  keyboardInset = 0,
  isKeyboardOpen = false,
  isInputFocused = false,
  anchorLatestTurn = false,
  scrollToEndTrigger = 0,
}: ChatMessageListProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const listRef = useRef<FlatList<Doc<"chats">>>(null);
  const sourcesSheetRef = useRef<ChatSourcesSheetRef>(null);
  const goalEditorSheetRef = useRef<GoalEditorSheetRef>(null);
  const [showScrollToBottom, setShowScrollToBottom] = useState(false);
  const [viewportHeight, setViewportHeight] = useState(0);
  const [measuredUser, setMeasuredUser] = useState<{
    id: string;
    height: number;
  } | null>(null);
  const [measuredAssistant, setMeasuredAssistant] = useState<{
    id: string;
    height: number;
  } | null>(null);

  const handlePressSources = useCallback((sources: ChatSource[]) => {
    sourcesSheetRef.current?.present(sources);
  }, []);

  const handleEditGoal = useCallback((goal: GoalItem) => {
    goalEditorSheetRef.current?.present(goal);
  }, []);

  const { lastUserIndex, lastAssistantIndex, lastUserId, lastAssistantId } =
    useMemo(() => {
      let userIdx = -1;
      for (let i = messages.length - 1; i >= 0; i--) {
        if (messages[i].role === "user") {
          userIdx = i;
          break;
        }
      }
      const assistantIdx =
        userIdx !== -1 &&
        userIdx + 1 < messages.length &&
        messages[userIdx + 1].role === "assistant"
          ? userIdx + 1
          : -1;
      return {
        lastUserIndex: userIdx,
        lastAssistantIndex: assistantIdx,
        lastUserId: userIdx !== -1 ? messages[userIdx]._id : null,
        lastAssistantId:
          assistantIdx !== -1 ? messages[assistantIdx]._id : null,
      };
    }, [messages]);

  const lastUserHeight =
    lastUserId !== null && measuredUser?.id === lastUserId
      ? measuredUser.height
      : DEFAULT_USER_BUBBLE_HEIGHT;
  const lastAssistantHeight =
    lastAssistantId !== null && measuredAssistant?.id === lastAssistantId
      ? measuredAssistant.height
      : DEFAULT_ASSISTANT_LOADING_HEIGHT;

  // Tracks whether the user is currently near the bottom (used when opening the keyboard).
  const isNearBottomRef = useRef(true);
  // True only when loading an existing session's history for the first time,
  // or briefly right after tapping Send to glide the user's bubble up to 78%.
  // Never follows AI streaming once the bubble is positioned!
  const shouldAutoScrollOnLayoutRef = useRef(!anchorLatestTurn);
  const isUserDraggingRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const dismissedInGestureRef = useRef(false);
  const currentScrollYRef = useRef(0);
  const contentHeightRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const prevKeyboardInsetRef = useRef(0);
  const prevTriggerRef = useRef(scrollToEndTrigger);
  const prevSessionIdRef = useRef<Id<"sessions"> | null>(sessionId);

  const scrollToBottomNow = useCallback((animated: boolean) => {
    const maxOffset = Math.max(
      0,
      contentHeightRef.current - viewportHeightRef.current
    );
    if (maxOffset > 0) {
      currentScrollYRef.current = maxOffset;
      listRef.current?.scrollToOffset({ offset: maxOffset, animated });
    }
  }, []);

  // Reset initial-load auto-scroll when switching to a different existing session
  useEffect(() => {
    if (sessionId !== prevSessionIdRef.current) {
      const switchedFromExisting =
        prevSessionIdRef.current !== null || !anchorLatestTurn;
      prevSessionIdRef.current = sessionId;
      if (switchedFromExisting && sessionId !== null && !anchorLatestTurn) {
        shouldAutoScrollOnLayoutRef.current = true;
        isNearBottomRef.current = true;
      }
    }
  }, [sessionId, anchorLatestTurn]);

  const syncScrollButtonVisibility = useCallback(
    (contentOffsetY: number, contentHeight: number, layoutHeight: number) => {
      const distanceFromBottom =
        contentHeight - (contentOffsetY + layoutHeight);
      const shouldShow =
        contentHeight > layoutHeight + 60 && distanceFromBottom > 140;
      setShowScrollToBottom((prev) =>
        prev === shouldShow ? prev : shouldShow
      );
      return distanceFromBottom;
    },
    []
  );

  const handlePressScrollToBottom = useCallback(() => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
    isNearBottomRef.current = true;
    setShowScrollToBottom(false);
    scrollToBottomNow(true);
  }, [scrollToBottomNow]);

  // 1. On Send: glide the user's newly sent bubble up to ~78% in the viewport ONCE,
  // then stay completely stationary as Xelma streams downward until the user scrolls.
  useEffect(() => {
    if (scrollToEndTrigger === prevTriggerRef.current) return;
    prevTriggerRef.current = scrollToEndTrigger;

    shouldAutoScrollOnLayoutRef.current = false;
    isNearBottomRef.current = false;
    const raf = requestAnimationFrame(() => scrollToBottomNow(true));
    const t1 = setTimeout(() => scrollToBottomNow(true), 80);
    const t2 = setTimeout(() => scrollToBottomNow(true), 180);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [scrollToEndTrigger, scrollToBottomNow]);

  // 2. When the keyboard opens (or resizes taller) and the user was already
  // at the bottom of the chat, scroll to keep the end visible above the keyboard.
  useEffect(() => {
    const grew = keyboardInset > prevKeyboardInsetRef.current;
    prevKeyboardInsetRef.current = keyboardInset;

    if (
      (grew || (isKeyboardOpen && keyboardInset > 0)) &&
      isNearBottomRef.current &&
      messages.length > 0
    ) {
      const raf = requestAnimationFrame(() => scrollToBottomNow(true));
      const t1 = setTimeout(() => scrollToBottomNow(true), 60);
      const t2 = setTimeout(() => scrollToBottomNow(true), 180);
      return () => {
        cancelAnimationFrame(raf);
        clearTimeout(t1);
        clearTimeout(t2);
      };
    }
  }, [keyboardInset, isKeyboardOpen, messages.length, scrollToBottomNow]);

  // Position the newly sent user message at least ~75-80% up from the bottom
  // (near the top of the viewport), shrinking smoothly 1:1 as Xelma's reply streams in.
  const extraTurnSpace = useMemo(() => {
    if (
      !anchorLatestTurn ||
      isInputFocused ||
      lastUserIndex <= 0 ||
      viewportHeight <= 0
    ) {
      return 0;
    }
    const lastTurnHeight =
      lastUserHeight +
      (lastAssistantIndex !== -1 ? SEPARATOR_HEIGHT + lastAssistantHeight : 0);
    const desiredTurnViewportSpace = Math.round(viewportHeight * 0.78);
    return Math.max(0, desiredTurnViewportSpace - lastTurnHeight);
  }, [
    anchorLatestTurn,
    isInputFocused,
    lastUserIndex,
    lastAssistantIndex,
    viewportHeight,
    lastUserHeight,
    lastAssistantHeight,
  ]);

  const footerHeight =
    bottomPadding +
    (isInputFocused ? keyboardInset : Math.max(keyboardInset, extraTurnSpace));

  return (
    <View style={styles.container}>
      <FlatList
        ref={listRef}
        style={styles.list}
        data={messages}
        keyExtractor={(item) => item._id}
        renderItem={({ item, index }) => {
          const isLastUser = index === lastUserIndex;
          const isLastAssistant = index === lastAssistantIndex;
          const bubble = (
            <ChatMessageBubble
              message={item}
              onRetry={onRetry}
              onFeedback={onFeedback}
              onPressSources={handlePressSources}
              onEditGoal={handleEditGoal}
              onLongPressUserMessage={
                item.role === "user" && onLongPressUserMessage
                  ? (msg, rect) =>
                      onLongPressUserMessage(msg, rect, isLastUser)
                  : undefined
              }
            />
          );

          if (!isLastUser && !isLastAssistant) {
            return bubble;
          }

          return (
            <View
              onLayout={(event) => {
                const h = Math.round(event.nativeEvent.layout.height);
                if (isLastUser) {
                  setMeasuredUser((prev) =>
                    prev && prev.id === item._id && Math.abs(prev.height - h) <= 2
                      ? prev
                      : { id: item._id, height: h }
                  );
                } else if (isLastAssistant) {
                  setMeasuredAssistant((prev) =>
                    prev && prev.id === item._id && Math.abs(prev.height - h) <= 2
                      ? prev
                      : { id: item._id, height: h }
                  );
                }
              }}
            >
              {bubble}
            </View>
          );
        }}
        contentContainerStyle={styles.contentContainer}
        ListFooterComponent={<View style={{ height: footerHeight }} />}
        scrollIndicatorInsets={{ bottom: keyboardInset }}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
        showsVerticalScrollIndicator={false}
        keyboardDismissMode="none"
        keyboardShouldPersistTaps="handled"
        scrollEventThrottle={16}
        onTouchStart={(event) => {
          touchStartRef.current = {
            x: event.nativeEvent.pageX,
            y: event.nativeEvent.pageY,
          };
          dismissedInGestureRef.current = false;
        }}
        onTouchMove={(event) => {
          if (
            !isKeyboardOpen ||
            dismissedInGestureRef.current ||
            !touchStartRef.current
          ) {
            return;
          }
          const dx = event.nativeEvent.pageX - touchStartRef.current.x;
          const dy = event.nativeEvent.pageY - touchStartRef.current.y;
          // Swiping down (scrolling toward the top of the chat) dismisses the keyboard.
          if (dy > 24 && dy > Math.abs(dx)) {
            dismissedInGestureRef.current = true;
            onDismissKeyboard?.();
          }
        }}
        onTouchEnd={() => {
          touchStartRef.current = null;
        }}
        onTouchCancel={() => {
          touchStartRef.current = null;
        }}
        onLayout={(event) => {
          const h = Math.round(event.nativeEvent.layout.height);
          viewportHeightRef.current = h;
          setViewportHeight((prev) => (Math.abs(prev - h) > 2 ? h : prev));
          if (shouldAutoScrollOnLayoutRef.current && !isUserDraggingRef.current) {
            scrollToBottomNow(false);
          }
        }}
        onContentSizeChange={(_w, h) => {
          contentHeightRef.current = h;
          const overflows = h > viewportHeightRef.current;
          if (!overflows) {
            isNearBottomRef.current = true;
            setShowScrollToBottom(false);
            return;
          }
          if (
            shouldAutoScrollOnLayoutRef.current &&
            !isUserDraggingRef.current
          ) {
            shouldAutoScrollOnLayoutRef.current = false;
            scrollToBottomNow(false);
            setShowScrollToBottom(false);
            return;
          }
          // When staying anchored while AI streams downward, reveal the
          // scroll-to-bottom button as soon as the reply overflows below the fold.
          syncScrollButtonVisibility(
            currentScrollYRef.current,
            h,
            viewportHeightRef.current
          );
        }}
        onScroll={(event) => {
          const { contentOffset, contentSize, layoutMeasurement } =
            event.nativeEvent;
          currentScrollYRef.current = contentOffset.y;
          syncScrollButtonVisibility(
            contentOffset.y,
            contentSize.height,
            layoutMeasurement.height
          );
        }}
        onScrollBeginDrag={() => {
          isUserDraggingRef.current = true;
          shouldAutoScrollOnLayoutRef.current = false;
          isNearBottomRef.current = false;
        }}
        onScrollEndDrag={(event) => {
          isUserDraggingRef.current = false;
          const { contentOffset, contentSize, layoutMeasurement } =
            event.nativeEvent;
          currentScrollYRef.current = contentOffset.y;
          const distanceFromBottom = syncScrollButtonVisibility(
            contentOffset.y,
            contentSize.height,
            layoutMeasurement.height
          );
          isNearBottomRef.current = distanceFromBottom < 72;
        }}
        onMomentumScrollEnd={(event) => {
          isUserDraggingRef.current = false;
          const { contentOffset, contentSize, layoutMeasurement } =
            event.nativeEvent;
          currentScrollYRef.current = contentOffset.y;
          const distanceFromBottom = syncScrollButtonVisibility(
            contentOffset.y,
            contentSize.height,
            layoutMeasurement.height
          );
          isNearBottomRef.current = distanceFromBottom < 72;
        }}
      />

      {showScrollToBottom && (
        <Animated.View
          entering={FadeIn.duration(140)}
          exiting={FadeOut.duration(120)}
          pointerEvents="box-none"
          style={[
            styles.scrollToBottomWrap,
            { bottom: keyboardInset + 12 },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Scroll to bottom"
            onPress={handlePressScrollToBottom}
            style={({ pressed }) => [
              styles.scrollToBottomButton,
              {
                backgroundColor: colors.surfaceElevated,
                borderColor: colors.border,
                shadowColor: colors.shadow,
                opacity: pressed ? 0.85 : 1,
                transform: [{ scale: pressed ? 0.94 : 1 }],
              },
            ]}
          >
            <Ionicons name="arrow-down" size={18} color={colors.text} />
          </Pressable>
        </Animated.View>
      )}

      <ChatSourcesSheet ref={sourcesSheetRef} />
      <GoalEditorSheet ref={goalEditorSheetRef} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: "relative",
  },
  list: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: 14,
  },
  separator: {
    height: 18,
  },
  scrollToBottomWrap: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
  },
  scrollToBottomButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 12,
    elevation: 6,
  },
});

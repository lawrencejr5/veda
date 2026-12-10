import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FlatList, StyleSheet, View } from "react-native";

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
import type { Doc, Id } from "@/convex/_generated/dataModel";

type ChatMessageListProps = {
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
  const listRef = useRef<FlatList<Doc<"chats">>>(null);
  const sourcesSheetRef = useRef<ChatSourcesSheetRef>(null);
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

  // True whenever the user is at/near the end of the chat.
  // Only released when the user actively drags upward, never by synthetic
  // layout/keyboard-inset size changes.
  const pinnedToBottomRef = useRef(true);
  const isUserDraggingRef = useRef(false);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const dismissedInGestureRef = useRef(false);
  const contentHeightRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const prevKeyboardInsetRef = useRef(0);
  const prevTriggerRef = useRef(scrollToEndTrigger);

  const scrollToBottomNow = useCallback((animated: boolean) => {
    const maxOffset = Math.max(
      0,
      contentHeightRef.current - viewportHeightRef.current
    );
    if (maxOffset > 0) {
      listRef.current?.scrollToOffset({ offset: maxOffset, animated });
    }
  }, []);

  // 1. Force scroll to end whenever the user sends a new message (keyboard open or closed).
  useEffect(() => {
    if (scrollToEndTrigger === prevTriggerRef.current) return;
    prevTriggerRef.current = scrollToEndTrigger;

    pinnedToBottomRef.current = true;
    const raf = requestAnimationFrame(() => scrollToBottomNow(true));
    const t1 = setTimeout(() => scrollToBottomNow(true), 80);
    const t2 = setTimeout(() => scrollToBottomNow(true), 220);
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [scrollToEndTrigger, scrollToBottomNow]);

  // 2. When the keyboard opens (or resizes taller) and the user was already
  // at the end of the chat, immediately scroll to keep the end visible.
  useEffect(() => {
    const grew = keyboardInset > prevKeyboardInsetRef.current;
    prevKeyboardInsetRef.current = keyboardInset;

    if (
      (grew || (isKeyboardOpen && keyboardInset > 0)) &&
      pinnedToBottomRef.current &&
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
    <>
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
          if (pinnedToBottomRef.current && !isUserDraggingRef.current) {
            scrollToBottomNow(false);
          }
        }}
        onContentSizeChange={(_w, h) => {
          contentHeightRef.current = h;
          const overflows = h > viewportHeightRef.current;
          if (!overflows) {
            pinnedToBottomRef.current = true;
            return;
          }
          if (pinnedToBottomRef.current && !isUserDraggingRef.current) {
            scrollToBottomNow(true);
          }
        }}
        onScrollBeginDrag={() => {
          isUserDraggingRef.current = true;
          pinnedToBottomRef.current = false;
        }}
        onScrollEndDrag={(event) => {
          isUserDraggingRef.current = false;
          const { contentOffset, contentSize, layoutMeasurement } =
            event.nativeEvent;
          const distanceFromBottom =
            contentSize.height - (contentOffset.y + layoutMeasurement.height);
          pinnedToBottomRef.current = distanceFromBottom < 72;
        }}
        onMomentumScrollEnd={(event) => {
          isUserDraggingRef.current = false;
          const { contentOffset, contentSize, layoutMeasurement } =
            event.nativeEvent;
          const distanceFromBottom =
            contentSize.height - (contentOffset.y + layoutMeasurement.height);
          pinnedToBottomRef.current = distanceFromBottom < 72;
        }}
      />

      <ChatSourcesSheet ref={sourcesSheetRef} />
    </>
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
  },
  contentContainer: {
    paddingTop: 14,
  },
  separator: {
    height: 18,
  },
});

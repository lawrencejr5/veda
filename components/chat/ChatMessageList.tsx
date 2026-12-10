import { useCallback, useEffect, useRef } from "react";
import { FlatList, StyleSheet, View } from "react-native";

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
  onDismissKeyboard?: () => void;
  bottomPadding?: number;
  keyboardInset?: number;
  isKeyboardOpen?: boolean;
  /** Increment whenever the user sends a new message to force scroll-to-end. */
  scrollToEndTrigger?: number;
};

export function ChatMessageList({
  messages,
  onRetry,
  onFeedback,
  onDismissKeyboard,
  bottomPadding = 24,
  keyboardInset = 0,
  isKeyboardOpen = false,
  scrollToEndTrigger = 0,
}: ChatMessageListProps) {
  const listRef = useRef<FlatList<Doc<"chats">>>(null);
  const sourcesSheetRef = useRef<ChatSourcesSheetRef>(null);

  const handlePressSources = useCallback((sources: ChatSource[]) => {
    sourcesSheetRef.current?.present(sources);
  }, []);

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

  const footerHeight = bottomPadding + keyboardInset;

  return (
    <>
      <FlatList
        ref={listRef}
        style={styles.list}
        data={messages}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <ChatMessageBubble
            message={item}
            onRetry={onRetry}
            onFeedback={onFeedback}
            onPressSources={handlePressSources}
          />
        )}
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
          viewportHeightRef.current = event.nativeEvent.layout.height;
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

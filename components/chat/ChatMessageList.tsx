import { useEffect, useRef } from "react";
import { FlatList, StyleSheet, View } from "react-native";

import { ChatMessageBubble } from "@/components/chat/ChatMessageBubble";
import type { Doc, Id } from "@/convex/_generated/dataModel";

type ChatMessageListProps = {
  messages: Doc<"chats">[];
  onRetry?: (assistantChatId: Id<"chats">) => void;
  bottomPadding?: number;
};

export function ChatMessageList({
  messages,
  onRetry,
  bottomPadding = 16,
}: ChatMessageListProps) {
  const listRef = useRef<FlatList<Doc<"chats">>>(null);
  const isNearBottomRef = useRef(true);
  const contentHeightRef = useRef(0);
  const viewportHeightRef = useRef(0);
  const lastCountRef = useRef(0);

  const lastMessage = messages[messages.length - 1];
  const lastContentLength = lastMessage?.content.length ?? 0;
  const lastStatus = lastMessage?.status;

  useEffect(() => {
    const countChanged = messages.length !== lastCountRef.current;
    lastCountRef.current = messages.length;

    if (messages.length === 0) return;

    const timer = setTimeout(() => {
      const overflows = contentHeightRef.current > viewportHeightRef.current;
      if (overflows && (countChanged || isNearBottomRef.current)) {
        listRef.current?.scrollToEnd({ animated: countChanged });
      }
    }, 40);
    return () => clearTimeout(timer);
  }, [messages.length, lastContentLength, lastStatus]);

  return (
    <FlatList
      ref={listRef}
      data={messages}
      keyExtractor={(item) => item._id}
      renderItem={({ item }) => (
        <ChatMessageBubble message={item} onRetry={onRetry} />
      )}
      contentContainerStyle={[
        styles.contentContainer,
        { paddingBottom: bottomPadding },
      ]}
      ItemSeparatorComponent={() => <View style={styles.separator} />}
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustContentInsets={false}
      showsVerticalScrollIndicator={false}
      keyboardDismissMode="on-drag"
      keyboardShouldPersistTaps="handled"
      scrollEventThrottle={64}
      onLayout={(event) => {
        viewportHeightRef.current = event.nativeEvent.layout.height;
      }}
      onContentSizeChange={(_w, h) => {
        contentHeightRef.current = h;
        if (h > viewportHeightRef.current && isNearBottomRef.current) {
          listRef.current?.scrollToEnd({ animated: false });
        }
      }}
      onScroll={(event) => {
        const { contentOffset, contentSize, layoutMeasurement } =
          event.nativeEvent;
        const distanceFromBottom =
          contentSize.height - (contentOffset.y + layoutMeasurement.height);
        isNearBottomRef.current = distanceFromBottom < 96;
      }}
    />
  );
}

const styles = StyleSheet.create({
  contentContainer: {
    paddingTop: 14,
  },
  separator: {
    height: 18,
  },
});

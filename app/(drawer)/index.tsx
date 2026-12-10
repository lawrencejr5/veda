import { useMutation, useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Alert,
  Keyboard,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedKeyboard,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { scheduleOnRN } from "react-native-worklets";

import { type ChatFeedbackValue } from "@/components/chat/ChatMessageBubble";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { type AiInsightItem } from "@/components/home/AiInsightCard";
import { ChatInputBar } from "@/components/home/ChatInputBar";
import { HomeHeader } from "@/components/home/HomeHeader";
import {
  HomePeekTray,
  PEEK_TRAY_HEIGHT,
} from "@/components/home/HomePeekTray";
import { type SuggestionItem } from "@/components/home/SuggestionCards";
import { type ScheduleEvent } from "@/components/home/TodayScheduleSection";
import { VedaHeroCenter } from "@/components/home/VedaHeroCenter";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { api } from "@/convex/_generated/api";
import type { Id } from "@/convex/_generated/dataModel";

const HERO_REST_PADDING = PEEK_TRAY_HEIGHT + 8;
// Keyboard offset (px) at which the "keyboard open" visuals are fully applied.
const KEYBOARD_PROGRESS_RANGE = 240;

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();
  const bottomInset = insets.bottom;

  const params = useLocalSearchParams<{ sessionId?: string }>();
  const activeSessionId: Id<"sessions"> | null =
    typeof params.sessionId === "string" && params.sessionId.length > 0
      ? (params.sessionId as Id<"sessions">)
      : null;
  const [isStartingChat, setIsStartingChat] = useState(false);

  const [message, setMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTrayExpanded, setIsTrayExpanded] = useState(false);
  const [isInputFocused, setIsInputFocused] = useState(false);
  const [isKeyboardVisible, setIsKeyboardVisible] = useState(false);
  const [keyboardHeightPx, setKeyboardHeightPx] = useState(0);
  const [stageHeight, setStageHeight] = useState(520);
  const [scrollToEndTrigger, setScrollToEndTrigger] = useState(0);

  const currentUser = useQuery(api.users.currentUser);
  const messages = useQuery(
    api.chat.listBySession,
    activeSessionId ? { sessionId: activeSessionId } : "skip"
  );
  const sendMessageMutation = useMutation(api.chat.sendMessage);
  const retryMessageMutation = useMutation(api.chat.retryMessage);
  const setFeedbackMutation = useMutation(
    api.chat.setFeedback
  ).withOptimisticUpdate((localStore, args) => {
    if (!activeSessionId) return;
    const current = localStore.getQuery(api.chat.listBySession, {
      sessionId: activeSessionId,
    });
    if (!current) return;
    localStore.setQuery(
      api.chat.listBySession,
      { sessionId: activeSessionId },
      current.map((msg) =>
        msg._id === args.chatId
          ? {
              ...msg,
              feedback: args.feedback ?? undefined,
              feedbackAt: args.feedback ? Date.now() : undefined,
            }
          : msg
      )
    );
  });

  const isChatting = activeSessionId !== null || isStartingChat;

  const expandProgress = useSharedValue(0);

  // Real keyboard height, updated every frame on the UI thread so every
  // element below moves in perfect sync with the system keyboard.
  const { height: keyboardHeight } = useAnimatedKeyboard();

  // Keyboard height above the safe-area bottom (the dock already sits there).
  const keyboardOffset = useDerivedValue(() =>
    Math.max(keyboardHeight.get() - bottomInset, 0)
  );

  const keyboardProgress = useDerivedValue(() =>
    interpolate(
      keyboardOffset.get(),
      [0, KEYBOARD_PROGRESS_RANGE],
      [0, 1],
      Extrapolation.CLAMP
    )
  );

  const isKeyboardOpen = isInputFocused || isKeyboardVisible;

  useEffect(() => {
    const subs: ReturnType<typeof Keyboard.addListener>[] = [];

    if (Platform.OS === "ios") {
      subs.push(
        Keyboard.addListener("keyboardWillShow", (event) => {
          setIsKeyboardVisible(true);
          setKeyboardHeightPx(event.endCoordinates?.height ?? 0);
        })
      );
      subs.push(
        Keyboard.addListener("keyboardDidShow", (event) => {
          setIsKeyboardVisible(true);
          setKeyboardHeightPx(event.endCoordinates?.height ?? 0);
        })
      );
      subs.push(
        Keyboard.addListener("keyboardWillHide", () => {
          setIsKeyboardVisible(false);
          setIsInputFocused(false);
          setKeyboardHeightPx(0);
        })
      );
    } else {
      subs.push(
        Keyboard.addListener("keyboardDidShow", (event) => {
          setIsKeyboardVisible(true);
          setKeyboardHeightPx(event.endCoordinates?.height ?? 0);
        })
      );
      subs.push(
        Keyboard.addListener("keyboardDidHide", () => {
          setIsKeyboardVisible(false);
          setIsInputFocused(false);
          setKeyboardHeightPx(0);
        })
      );
    }

    return () => {
      subs.forEach((sub) => sub.remove());
    };
  }, []);

  const collapseTray = useCallback(() => {
    setIsTrayExpanded(false);
    expandProgress.set(
      withSpring(0, { damping: 22, stiffness: 220, mass: 0.9 })
    );
  }, [expandProgress]);

  const dismissKeyboard = useCallback(() => {
    setIsInputFocused(false);
    Keyboard.dismiss();
  }, []);

  const dismissKeyboardPan = useMemo(
    () =>
      Gesture.Pan()
        .enabled(isKeyboardOpen && !isChatting)
        .activeOffsetY([10, 100])
        .failOffsetX([-20, 20])
        .onEnd((event) => {
          if (event.translationY > 24 || event.velocityY > 220) {
            scheduleOnRN(dismissKeyboard);
          }
        }),
    [isKeyboardOpen, isChatting, dismissKeyboard]
  );

  // Hero stays centered in the free space between header and chat input:
  // the bottom peek padding is released while the keyboard eats space below.
  const heroSlotAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateY:
          (HERO_REST_PADDING / 2) * keyboardProgress.get() -
          keyboardOffset.get() / 2,
      },
    ],
  }));

  const keyboardInset = Math.max(keyboardHeightPx - bottomInset, 0);

  // Peek tray slides down and fades out as the keyboard rises.
  const peekTrayAnimatedStyle = useAnimatedStyle(() => {
    const kb = keyboardProgress.get();
    return {
      opacity: interpolate(kb, [0, 0.6], [1, 0], Extrapolation.CLAMP),
      transform: [
        {
          translateY: interpolate(kb, [0, 1], [0, 40], Extrapolation.CLAMP),
        },
      ],
    };
  });

  // Chat input rides on top of the keyboard, frame-perfectly in sync.
  const inputDockAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: -keyboardOffset.get() }],
  }));

  const handleNewChat = useCallback(() => {
    dismissKeyboard();
    setMessage("");
    setIsStartingChat(false);
    router.setParams({ sessionId: undefined });
  }, [dismissKeyboard]);

  const handleSelectSuggestion = (suggestion: SuggestionItem) => {
    setIsRecording(false);
    setMessage(suggestion.prompt);
  };

  const handlePressInsight = (insight: AiInsightItem) => {
    setIsRecording(false);
    setMessage(insight.prompt);
    collapseTray();
  };

  const handlePressEvent = (event: ScheduleEvent) => {
    setIsRecording(false);
    setMessage(`Tell me more about my ${event.time} event: "${event.summary}"`);
    collapseTray();
  };

  const handleSend = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;

      setMessage("");
      setIsRecording(false);
      setScrollToEndTrigger((n) => n + 1);
      if (isTrayExpanded) {
        collapseTray();
      }

      const creatingNew = activeSessionId === null;
      if (creatingNew) {
        setIsStartingChat(true);
      }

      try {
        const result = await sendMessageMutation({
          sessionId: activeSessionId ?? undefined,
          content: trimmed,
        });

        if (creatingNew || result.sessionId !== activeSessionId) {
          router.setParams({ sessionId: result.sessionId });
        }
      } catch (err) {
        setMessage(trimmed);
        if (creatingNew) {
          setIsStartingChat(false);
        }
        const detail =
          err instanceof Error
            ? err.message
            : "Could not send message. Please try again.";
        Alert.alert("Message failed", detail);
      } finally {
        setIsStartingChat(false);
      }
    },
    [activeSessionId, collapseTray, isTrayExpanded, sendMessageMutation]
  );

  const handleRetryMessage = useCallback(
    (assistantChatId: Id<"chats">) => {
      void retryMessageMutation({ assistantChatId }).catch(() => {
        Alert.alert("Retry failed", "Please check your connection and try again.");
      });
    },
    [retryMessageMutation]
  );

  const handleFeedbackMessage = useCallback(
    (assistantChatId: Id<"chats">, feedback: ChatFeedbackValue) => {
      void setFeedbackMutation({ chatId: assistantChatId, feedback }).catch(
        () => {
          Alert.alert(
            "Feedback failed",
            "Could not save your feedback right now. Please try again."
          );
        }
      );
    },
    [setFeedbackMutation]
  );

  const handlePressVoice = () => {
    setIsRecording((prev) => !prev);
  };

  const handleInputFocus = () => {
    setIsInputFocused(true);
    if (isTrayExpanded) {
      collapseTray();
    }
  };

  const greetingName = currentUser?.displayName ?? currentUser?.name;

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <Pressable
        accessible={false}
        onPress={dismissKeyboard}
        style={[styles.headerWrap, { backgroundColor: colors.background }]}
      >
        <HomeHeader
          isChatting={isChatting}
          onPressNewChat={handleNewChat}
          onPressNotifications={() => {
            dismissKeyboard();
            Alert.alert("Notifications", "You have no new notifications.");
          }}
        />
      </Pressable>

      {/* Main Stage: Either Active Chat Thread or Home Hero + Peek Tray */}
      <GestureDetector gesture={dismissKeyboardPan}>
        <View
          style={styles.stage}
          onLayout={(event) => {
            const h = event.nativeEvent.layout.height;
            if (h > 0) setStageHeight(h);
          }}
        >
          {isChatting ? (
            <View key="chat-stage" style={styles.flex}>
              <ChatMessageList
                messages={messages ?? []}
                onRetry={handleRetryMessage}
                onFeedback={handleFeedbackMessage}
                onDismissKeyboard={dismissKeyboard}
                bottomPadding={24}
                keyboardInset={keyboardInset}
                isKeyboardOpen={isKeyboardOpen}
                scrollToEndTrigger={scrollToEndTrigger}
              />
            </View>
          ) : (
            <View key="home-stage" style={styles.flex}>
              <Animated.View style={[styles.heroSlot, heroSlotAnimatedStyle]}>
                <Pressable
                  accessible={false}
                  onPress={dismissKeyboard}
                  style={styles.flex}
                >
                  <VedaHeroCenter
                    userName={greetingName}
                    expandProgress={expandProgress}
                    keyboardProgress={keyboardProgress}
                    isTrayExpanded={isTrayExpanded}
                    isKeyboardOpen={isKeyboardOpen}
                    onSelectSuggestion={handleSelectSuggestion}
                  />
                </Pressable>
              </Animated.View>

              <Animated.View
                pointerEvents={isKeyboardOpen ? "none" : "box-none"}
                style={[styles.peekOverlayWrap, peekTrayAnimatedStyle]}
              >
                <HomePeekTray
                  containerHeight={stageHeight}
                  isExpanded={isTrayExpanded}
                  expandProgress={expandProgress}
                  onToggleExpand={setIsTrayExpanded}
                  onPressInsight={handlePressInsight}
                  onPressEvent={handlePressEvent}
                />
              </Animated.View>
            </View>
          )}
        </View>
      </GestureDetector>

      {/* Bottom Chat Input Box (follows the keyboard) */}
      <Animated.View
        style={[
          styles.inputDock,
          { backgroundColor: colors.background },
          inputDockAnimatedStyle,
        ]}
      >
        <ChatInputBar
          value={message}
          onChangeText={(text) => {
            if (isRecording && text.length > 0) {
              setIsRecording(false);
            }
            setMessage(text);
          }}
          onFocus={handleInputFocus}
          onBlur={() => setIsInputFocused(false)}
          onSend={(text) => {
            void handleSend(text);
          }}
          onPressVoice={handlePressVoice}
          isRecording={isRecording}
        />
      </Animated.View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  headerWrap: {
    zIndex: 20,
  },
  stage: {
    flex: 1,
    position: "relative",
    overflow: "hidden",
  },
  heroSlot: {
    flex: 1,
    paddingBottom: HERO_REST_PADDING,
  },
  peekOverlayWrap: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  inputDock: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    zIndex: 10,
  },
});

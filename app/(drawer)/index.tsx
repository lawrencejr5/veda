import { useMutation, useQuery } from "convex/react";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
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

import {
  ChatBubbleFloatingMenu,
  type BubbleAnchorRect,
  type ChatBubbleMenuTarget,
} from "@/components/chat/ChatBubbleFloatingMenu";
import { type ChatFeedbackValue } from "@/components/chat/ChatMessageBubble";
import { ChatMessageList } from "@/components/chat/ChatMessageList";
import { type AiInsightItem } from "@/components/home/AiInsightCard";
import { ChatInputBar, type ChatInputRef } from "@/components/home/ChatInputBar";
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
import type { Doc, Id } from "@/convex/_generated/dataModel";

type OptimisticExchange = {
  localId: string;
  targetSessionId: Id<"sessions"> | null;
  resolvedSessionId?: Id<"sessions">;
  resolvedUserChatId?: Id<"chats">;
  resolvedAssistantChatId?: Id<"chats">;
  userMessage: Doc<"chats">;
  assistantMessage: Doc<"chats">;
};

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
  const [optimisticExchange, setOptimisticExchange] =
    useState<OptimisticExchange | null>(null);
  const [stoppedSnapshots, setStoppedSnapshots] = useState<
    Record<string, string>
  >({});
  const [anchoredSessionKey, setAnchoredSessionKey] = useState<string | null>(
    null
  );
  const [bubbleMenuTarget, setBubbleMenuTarget] =
    useState<ChatBubbleMenuTarget | null>(null);
  const pendingStopLocalIdRef = useRef<string | null>(null);
  const pendingUndoLocalIdRef = useRef<string | null>(null);
  const prevSessionIdRef = useRef<Id<"sessions"> | null>(activeSessionId);
  const chatInputRef = useRef<ChatInputRef | null>(null);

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
  const stopGenerationMutation = useMutation(
    api.chat.stopGeneration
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
        msg._id === args.assistantChatId &&
        msg.status !== "error" &&
        msg.status !== "stopped"
          ? {
              ...msg,
              status: "stopped" as const,
              ...(args.content !== undefined ? { content: args.content } : {}),
            }
          : msg
      )
    );
  });
  const undoLastMessageMutation = useMutation(
    api.chat.undoLastMessage
  ).withOptimisticUpdate((localStore, args) => {
    if (!activeSessionId) return;
    const current = localStore.getQuery(api.chat.listBySession, {
      sessionId: activeSessionId,
    });
    if (!current) return;
    const targetIdx = current.findIndex((msg) => msg._id === args.userChatId);
    if (targetIdx === -1) return;
    localStore.setQuery(
      api.chat.listBySession,
      { sessionId: activeSessionId },
      current.slice(0, targetIdx)
    );
  });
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

  const activeOptimistic = useMemo(() => {
    if (!optimisticExchange) return null;
    const matchesSession =
      optimisticExchange.targetSessionId === activeSessionId ||
      (optimisticExchange.resolvedSessionId !== undefined &&
        optimisticExchange.resolvedSessionId === activeSessionId);
    if (!matchesSession) return null;

    if (
      optimisticExchange.resolvedUserChatId &&
      messages?.some((m) => m._id === optimisticExchange.resolvedUserChatId)
    ) {
      return null;
    }
    return optimisticExchange;
  }, [optimisticExchange, activeSessionId, messages]);

  // Clear optimisticExchange as soon as Convex live messages take over so it
  // can never resurrect on Home (activeSessionId === null) after navigating away.
  useEffect(() => {
    if (
      !optimisticExchange?.resolvedUserChatId ||
      !messages?.some((m) => m._id === optimisticExchange.resolvedUserChatId)
    ) {
      return;
    }
    const syncedLocalId = optimisticExchange.localId;
    const timer = setTimeout(() => {
      setOptimisticExchange((prev) =>
        prev && prev.localId === syncedLocalId ? null : prev
      );
    }, 0);
    return () => clearTimeout(timer);
  }, [optimisticExchange, messages]);

  // Whenever we navigate away from a live session (e.g. Home, New Chat, Delete
  // in drawer, or switching to another chat), wipe transient session state.
  useEffect(() => {
    const prevSessionId = prevSessionIdRef.current;
    prevSessionIdRef.current = activeSessionId;

    if (prevSessionId !== null && prevSessionId !== activeSessionId) {
      const timer = setTimeout(() => {
        setOptimisticExchange(null);
        setAnchoredSessionKey(null);
        setBubbleMenuTarget(null);
        pendingStopLocalIdRef.current = null;
        pendingUndoLocalIdRef.current = null;
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [activeSessionId]);

  const displayedMessages = useMemo<Doc<"chats">[]>(() => {
    const live = (messages ?? []).map((msg) => {
      const frozenContent = stoppedSnapshots[msg._id];
      if (frozenContent !== undefined) {
        return {
          ...msg,
          status: "stopped" as const,
          content: frozenContent,
        };
      }
      return msg;
    });
    if (!activeOptimistic) return live;
    return [
      ...live,
      activeOptimistic.userMessage,
      activeOptimistic.assistantMessage,
    ];
  }, [messages, activeOptimistic, stoppedSnapshots]);

  const anchorLatestTurn =
    anchoredSessionKey !== null &&
    anchoredSessionKey === (activeSessionId ?? "new");

  const activeGeneratingMessage = useMemo<Doc<"chats"> | null>(() => {
    for (let i = displayedMessages.length - 1; i >= 0; i--) {
      const msg = displayedMessages[i];
      if (
        msg.role === "assistant" &&
        (msg.status === "pending" ||
          msg.status === "searching" ||
          msg.status === "planning_goal" ||
          msg.status === "updating_schedule" ||
          msg.status === "streaming")
      ) {
        return msg;
      }
    }
    return null;
  }, [displayedMessages]);

  const isGenerating = activeGeneratingMessage !== null;
  const isChatting = activeSessionId !== null || activeOptimistic !== null;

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
    setOptimisticExchange(null);
    setAnchoredSessionKey(null);
    setBubbleMenuTarget(null);
    pendingStopLocalIdRef.current = null;
    pendingUndoLocalIdRef.current = null;
    router.setParams({ sessionId: "" });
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

      dismissKeyboard();
      setMessage("");
      setIsRecording(false);
      if (isTrayExpanded) {
        collapseTray();
      }

      const now = Date.now();
      const localId = `${now}-${Math.random().toString(36).slice(2, 8)}`;
      const sessionPlaceholder =
        activeSessionId ?? (`optimistic-session-${localId}` as Id<"sessions">);
      const userPlaceholder =
        currentUser?._id ?? (`optimistic-user-id` as Id<"users">);

      const newOptimistic: OptimisticExchange = {
        localId,
        targetSessionId: activeSessionId,
        userMessage: {
          _id: `optimistic-user-${localId}` as Id<"chats">,
          _creationTime: now,
          sessionId: sessionPlaceholder,
          userId: userPlaceholder,
          role: "user",
          content: trimmed,
          inputMode: "text",
          status: "complete",
        },
        assistantMessage: {
          _id: `optimistic-assistant-${localId}` as Id<"chats">,
          _creationTime: now + 1,
          sessionId: sessionPlaceholder,
          userId: userPlaceholder,
          role: "assistant",
          content: "",
          inputMode: "text",
          status: "pending",
        },
      };

      pendingStopLocalIdRef.current = null;
      setOptimisticExchange(newOptimistic);
      setAnchoredSessionKey(activeSessionId ?? "new");
      setScrollToEndTrigger((n) => n + 1);

      const creatingNew = activeSessionId === null;

      try {
        const result = await sendMessageMutation({
          sessionId: activeSessionId ?? undefined,
          content: trimmed,
        });

        setOptimisticExchange((prev) =>
          prev && prev.localId === localId
            ? {
                ...prev,
                resolvedSessionId: result.sessionId,
                resolvedUserChatId: result.userChatId,
                resolvedAssistantChatId: result.assistantChatId,
              }
            : prev
        );

        if (creatingNew || result.sessionId !== activeSessionId) {
          setAnchoredSessionKey(result.sessionId);
          router.setParams({ sessionId: result.sessionId });
        }

        if (pendingUndoLocalIdRef.current === localId) {
          pendingUndoLocalIdRef.current = null;
          pendingStopLocalIdRef.current = null;
          void undoLastMessageMutation({
            userChatId: result.userChatId,
          })
            .then((undoResult) => {
              if (undoResult.sessionDeleted) {
                router.setParams({ sessionId: "" });
              }
            })
            .catch(() => {});
          return;
        }

        if (pendingStopLocalIdRef.current === localId) {
          pendingStopLocalIdRef.current = null;
          setStoppedSnapshots((prev) => ({
            ...prev,
            [result.assistantChatId]: "",
          }));
          void stopGenerationMutation({
            assistantChatId: result.assistantChatId,
            content: "",
          }).catch(() => {});
        }
      } catch (err) {
        setOptimisticExchange((prev) =>
          prev && prev.localId === localId ? null : prev
        );
        if (pendingUndoLocalIdRef.current === localId) {
          pendingUndoLocalIdRef.current = null;
        }
        if (pendingStopLocalIdRef.current === localId) {
          pendingStopLocalIdRef.current = null;
        }
        setMessage(trimmed);
        const detail =
          err instanceof Error
            ? err.message
            : "Could not send message. Please try again.";
        Alert.alert("Message failed", detail);
      }
    },
    [
      activeSessionId,
      collapseTray,
      currentUser?._id,
      dismissKeyboard,
      isTrayExpanded,
      sendMessageMutation,
      stopGenerationMutation,
      undoLastMessageMutation,
    ]
  );

  const handleLongPressUserMessage = useCallback(
    (msg: Doc<"chats">, rect: BubbleAnchorRect, canUndo: boolean) => {
      dismissKeyboard();
      setBubbleMenuTarget({
        chatId: msg._id,
        content: msg.content,
        canUndo,
        rect,
      });
    },
    [dismissKeyboard]
  );

  const handleUndoMessage = useCallback(
    (userChatId: Id<"chats">, content: string) => {
      setMessage(content);
      setAnchoredSessionKey(null);

      setTimeout(() => {
        chatInputRef.current?.focus();
      }, 140);

      const isOptimisticUser =
        activeOptimistic !== null &&
        userChatId === activeOptimistic.userMessage._id;

      if (isOptimisticUser) {
        const targetLocalId = activeOptimistic.localId;
        const resolvedUserId = activeOptimistic.resolvedUserChatId;
        setOptimisticExchange((prev) =>
          prev && prev.localId === targetLocalId ? null : prev
        );

        if (resolvedUserId) {
          void undoLastMessageMutation({ userChatId: resolvedUserId })
            .then((undoResult) => {
              if (undoResult.sessionDeleted) {
                router.setParams({ sessionId: "" });
              }
            })
            .catch(() => {
              Alert.alert(
                "Undo failed",
                "Could not undo that message. Please try again."
              );
            });
        } else {
          pendingUndoLocalIdRef.current = targetLocalId;
        }
        return;
      }

      void undoLastMessageMutation({ userChatId })
        .then((undoResult) => {
          if (undoResult.sessionDeleted) {
            router.setParams({ sessionId: "" });
          }
        })
        .catch(() => {
          Alert.alert(
            "Undo failed",
            "Could not undo that message. Please try again."
          );
        });
    },
    [activeOptimistic, undoLastMessageMutation]
  );

  const handleStopGeneration = useCallback(() => {
    if (!activeGeneratingMessage) return;

    const frozenContent = activeGeneratingMessage.content;
    const isOptimisticAssistant =
      activeOptimistic !== null &&
      activeGeneratingMessage._id === activeOptimistic.assistantMessage._id;

    if (isOptimisticAssistant) {
      const targetLocalId = activeOptimistic.localId;
      setOptimisticExchange((prev) =>
        prev && prev.localId === targetLocalId
          ? {
              ...prev,
              assistantMessage: {
                ...prev.assistantMessage,
                status: "stopped",
                content: frozenContent,
              },
            }
          : prev
      );

      if (activeOptimistic.resolvedAssistantChatId) {
        const resolvedId = activeOptimistic.resolvedAssistantChatId;
        setStoppedSnapshots((prev) => ({
          ...prev,
          [resolvedId]: frozenContent,
        }));
        void stopGenerationMutation({
          assistantChatId: resolvedId,
          content: frozenContent,
        }).catch(() => {});
      } else {
        pendingStopLocalIdRef.current = targetLocalId;
      }
      return;
    }

    const targetChatId = activeGeneratingMessage._id;
    setStoppedSnapshots((prev) => ({
      ...prev,
      [targetChatId]: frozenContent,
    }));
    void stopGenerationMutation({
      assistantChatId: targetChatId,
      content: frozenContent,
    }).catch(() => {});
  }, [activeGeneratingMessage, activeOptimistic, stopGenerationMutation]);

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
    <View style={[styles.safeArea, { backgroundColor: colors.background }]}>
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
                sessionId={activeSessionId}
                messages={displayedMessages}
                onRetry={handleRetryMessage}
                onFeedback={handleFeedbackMessage}
                onLongPressUserMessage={handleLongPressUserMessage}
                onDismissKeyboard={dismissKeyboard}
                bottomPadding={24}
                keyboardInset={keyboardInset}
                isKeyboardOpen={isKeyboardOpen}
                isInputFocused={isInputFocused}
                anchorLatestTurn={anchorLatestTurn}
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
          inputRef={chatInputRef}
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
          onStop={handleStopGeneration}
          isRecording={isRecording}
          isGenerating={isGenerating}
        />
      </Animated.View>
      </SafeAreaView>

      <ChatBubbleFloatingMenu
        target={bubbleMenuTarget}
        onClose={() => setBubbleMenuTarget(null)}
        onUndo={handleUndoMessage}
      />
    </View>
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

import { useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import { useSharedValue, withSpring } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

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

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [message, setMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isTrayExpanded, setIsTrayExpanded] = useState(false);
  const [stageHeight, setStageHeight] = useState(520);

  const expandProgress = useSharedValue(0);

  const collapseTray = () => {
    setIsTrayExpanded(false);
    expandProgress.set(
      withSpring(0, { damping: 22, stiffness: 220, mass: 0.9 })
    );
  };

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

  const handleSend = (text: string) => {
    setMessage("");
    Keyboard.dismiss();
    Alert.alert("Message sent to Veda", text);
  };

  const handlePressVoice = () => {
    setIsRecording((prev) => !prev);
  };

  return (
    <SafeAreaView
      edges={["top", "bottom"]}
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        <HomeHeader
          onPressNotifications={() =>
            Alert.alert("Notifications", "You have no new notifications.")
          }
        />

        {/* Center Minimal Hero + Expandable Peek Tray */}
        <View
          style={styles.stage}
          onLayout={(event) => {
            const h = event.nativeEvent.layout.height;
            if (h > 0) setStageHeight(h);
          }}
        >
          <View style={styles.heroSlot}>
            <VedaHeroCenter
              expandProgress={expandProgress}
              isTrayExpanded={isTrayExpanded}
              onSelectSuggestion={handleSelectSuggestion}
            />
          </View>

          <HomePeekTray
            containerHeight={stageHeight}
            isExpanded={isTrayExpanded}
            expandProgress={expandProgress}
            onToggleExpand={setIsTrayExpanded}
            onPressInsight={handlePressInsight}
            onPressEvent={handlePressEvent}
          />
        </View>

        {/* Bottom Chat Input Box */}
        <View
          style={[styles.inputDock, { backgroundColor: colors.background }]}
        >
          <ChatInputBar
            value={message}
            onChangeText={(text) => {
              if (isRecording && text.length > 0) {
                setIsRecording(false);
              }
              setMessage(text);
            }}
            onSend={handleSend}
            onPressVoice={handlePressVoice}
            isRecording={isRecording}
          />
        </View>
      </KeyboardAvoidingView>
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
  stage: {
    flex: 1,
    position: "relative",
  },
  heroSlot: {
    flex: 1,
    paddingBottom: PEEK_TRAY_HEIGHT + 8,
  },
  inputDock: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
  },
});

import { useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import {
  AiInsightCard,
  type AiInsightItem,
} from "@/components/home/AiInsightCard";
import { ChatInputBar } from "@/components/home/ChatInputBar";
import { HomeHeader } from "@/components/home/HomeHeader";
import {
  SuggestionCards,
  type SuggestionItem,
} from "@/components/home/SuggestionCards";
import {
  TodayScheduleSection,
  type ScheduleEvent,
} from "@/components/home/TodayScheduleSection";
import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [message, setMessage] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isSwipingInsight, setIsSwipingInsight] = useState(false);

  const handleSelectSuggestion = (suggestion: SuggestionItem) => {
    setIsRecording(false);
    setMessage(suggestion.prompt);
  };

  const handlePressInsight = (insight: AiInsightItem) => {
    setIsRecording(false);
    setMessage(insight.prompt);
  };

  const handleSend = (text: string) => {
    setMessage("");
    Keyboard.dismiss();
    Alert.alert("Message sent to Veda", text);
  };

  const handlePressVoice = () => {
    setIsRecording((prev) => !prev);
  };

  const handlePressEvent = (event: ScheduleEvent) => {
    setIsRecording(false);
    setMessage(`Tell me more about my ${event.time} event: "${event.summary}"`);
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

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          scrollEnabled={!isSwipingInsight}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Editorial Greeting */}
          <View style={styles.greetingSection}>
            <Text
              style={[styles.greetingName, { color: colors.textSecondary }]}
            >
              Hey Lawrencejr,
            </Text>
            <Text style={[styles.greetingHeadline, { color: colors.text }]}>
              What can I help you with today?
            </Text>
          </View>

          {/* Compact Suggestion Chips */}
          <SuggestionCards onSelectSuggestion={handleSelectSuggestion} />

          {/* Swipeable AI Insights Stack */}
          <AiInsightCard
            onPressInsight={handlePressInsight}
            onSwipeStateChange={setIsSwipingInsight}
          />

          {/* Compact Today's Schedule */}
          <TodayScheduleSection onPressEvent={handlePressEvent} />
        </ScrollView>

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
  scrollContent: {
    flexGrow: 1,
    justifyContent: "space-between",
    paddingTop: 8,
    paddingBottom: 14,
    gap: 16,
  },
  greetingSection: {
    paddingHorizontal: 20,
    gap: 2,
  },
  greetingName: {
    fontFamily: "font-medium",
    fontSize: 18,
    letterSpacing: -0.3,
  },
  greetingHeadline: {
    fontFamily: "font-bold",
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  inputDock: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 8,
  },
});

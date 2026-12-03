import { useState } from 'react';
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-screens/experimental';

import { ChatInputBar } from '@/components/home/ChatInputBar';
import { HomeHeader } from '@/components/home/HomeHeader';
import {
  SuggestionCards,
  type SuggestionItem,
} from '@/components/home/SuggestionCards';
import {
  TodayScheduleSection,
  type ScheduleEvent,
} from '@/components/home/TodayScheduleSection';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const [message, setMessage] = useState('');
  const [isRecording, setIsRecording] = useState(false);

  const handleSelectSuggestion = (suggestion: SuggestionItem) => {
    setIsRecording(false);
    setMessage(suggestion.prompt);
  };

  const handleSend = (text: string) => {
    setMessage('');
    Keyboard.dismiss();
    // Placeholder until chat backend / screen is wired up
    Alert.alert('Message sent to Veda', text);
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
      edges={{ top: true, bottom: true }}
      insetType="all"
      style={[styles.safeArea, { backgroundColor: colors.background }]}
    >
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <HomeHeader
          onPressSidebar={() =>
            Alert.alert('Sidebar', 'Sidebar navigation coming soon.')
          }
          onPressNotifications={() =>
            Alert.alert('Notifications', 'You have no new notifications.')
          }
        />

        <ScrollView
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          contentInsetAdjustmentBehavior="never"
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Big Editorial Greeting */}
          <View style={styles.greetingSection}>
            <Text style={[styles.greetingName, { color: colors.textSecondary }]}>
              Hey Lawrencejr,
            </Text>
            <Text style={[styles.greetingHeadline, { color: colors.text }]}>
              What can I help you with today?
            </Text>
          </View>

          {/* Suggestion Cards */}
          <SuggestionCards onSelectSuggestion={handleSelectSuggestion} />

          {/* Today's Schedule */}
          <TodayScheduleSection onPressEvent={handlePressEvent} />
        </ScrollView>

        {/* Bottom Chat Input Box */}
        <View
          style={[
            styles.inputDock,
            { backgroundColor: colors.background },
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
    paddingTop: 12,
    paddingBottom: 20,
    gap: 24,
  },
  greetingSection: {
    paddingHorizontal: 20,
    gap: 4,
  },
  greetingName: {
    fontFamily: 'font-medium',
    fontSize: 22,
    letterSpacing: -0.4,
  },
  greetingHeadline: {
    fontFamily: 'font-bold',
    fontSize: 32,
    lineHeight: 38,
    letterSpacing: -0.8,
  },
  inputDock: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native';

import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type ChatInputBarProps = {
  value: string;
  onChangeText: (text: string) => void;
  onSend: (message: string) => void;
  onPressVoice: () => void;
  onFocus?: () => void;
  onBlur?: () => void;
  isRecording?: boolean;
};

export function ChatInputBar({
  value,
  onChangeText,
  onSend,
  onPressVoice,
  onFocus,
  onBlur,
  isRecording = false,
}: ChatInputBarProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const hasText = value.trim().length > 0;

  const handleActionPress = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(
        hasText
          ? Haptics.ImpactFeedbackStyle.Medium
          : Haptics.ImpactFeedbackStyle.Light
      );
    }

    if (hasText) {
      onSend(value.trim());
    } else {
      onPressVoice();
    }
  };

  return (
    <View
      style={[
        styles.inputShell,
        {
          backgroundColor: colors.surface,
          borderColor: isRecording ? colors.primary : colors.border,
          shadowColor: colors.shadow,
        },
      ]}
    >
      <TextInput
        value={value}
        onChangeText={onChangeText}
        onFocus={onFocus}
        onBlur={onBlur}
        placeholder={isRecording ? 'Listening...' : 'Ask Veda anything...'}
        placeholderTextColor={isRecording ? colors.primary : colors.textMuted}
        multiline
        maxLength={1000}
        returnKeyType="default"
        style={[styles.textInput, { color: colors.text }]}
      />

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          hasText
            ? 'Send message'
            : isRecording
              ? 'Stop voice recording'
              : 'Start voice recording'
        }
        onPress={handleActionPress}
        style={({ pressed }) => [
          styles.actionButton,
          {
            backgroundColor: hasText
              ? colors.primary
              : isRecording
                ? colors.error
                : colors.accent,
            transform: [{ scale: pressed ? 0.93 : 1 }],
          },
        ]}
      >
        <Ionicons
          name={
            hasText
              ? 'arrow-up'
              : isRecording
                ? 'stop'
                : 'mic'
          }
          size={hasText ? 20 : 19}
          color={
            hasText
              ? colors.onPrimary
              : isRecording
                ? colors.onPrimary
                : colors.onAccent
          }
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  inputShell: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    borderRadius: 28,
    borderWidth: 1,
    paddingLeft: 18,
    paddingRight: 8,
    paddingVertical: 8,
    gap: 10,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 1,
    shadowRadius: 16,
    elevation: 4,
  },
  textInput: {
    flex: 1,
    fontFamily: 'font-regular',
    fontSize: 15.5,
    lineHeight: 21,
    minHeight: 38,
    maxHeight: 110,
    paddingTop: Platform.OS === 'ios' ? 9 : 7,
    paddingBottom: Platform.OS === 'ios' ? 9 : 7,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
});

import Ionicons from '@expo/vector-icons/Ionicons';
import * as Haptics from 'expo-haptics';
import {
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  getPlatformIcon,
  type InsightEntry,
} from '@/components/insights/insightsData';
import { useColorScheme } from '@/components/useColorScheme';
import Colors from '@/constants/Colors';

type InsightDetailModalProps = {
  insight: InsightEntry | null;
  onClose: () => void;
  onAskVeda: (insight: InsightEntry) => void;
  onToggleHandled: (id: string) => void;
  onDismiss: (id: string) => void;
};

export function InsightDetailModal({
  insight,
  onClose,
  onAskVeda,
  onToggleHandled,
  onDismiss,
}: InsightDetailModalProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  if (!insight) return null;

  const triggerHaptic = () => {
    if (Platform.OS !== 'web') {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  return (
    <Modal
      visible={!!insight}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable style={styles.backdrop} onPress={onClose} />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          {/* Sheet Top Bar */}
          <View style={styles.topRow}>
            <View style={styles.sourceGroup}>
              <View
                style={[
                  styles.platformBadge,
                  { backgroundColor: colors.primary },
                ]}
              >
                <Ionicons
                  name={getPlatformIcon(insight.platform)}
                  size={16}
                  color={colors.onPrimary}
                />
              </View>
              <View>
                <Text style={[styles.sourceName, { color: colors.text }]}>
                  {insight.sourceLabel} · {insight.sender}
                </Text>
                <Text style={[styles.timeText, { color: colors.textMuted }]}>
                  {insight.timeAgo}
                </Text>
              </View>
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close insight details"
              onPress={onClose}
              style={[
                styles.closeButton,
                { backgroundColor: colors.surfaceMuted },
              ]}
            >
              <Ionicons name="close" size={18} color={colors.textSecondary} />
            </Pressable>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.body}
          >
            <Text style={[styles.title, { color: colors.text }]}>
              {insight.title}
            </Text>

            <Text style={[styles.summary, { color: colors.textSecondary }]}>
              {insight.summary}
            </Text>

            {/* Original Source Snippet */}
            <View
              style={[
                styles.snippetBox,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                },
              ]}
            >
              <View style={styles.snippetHeader}>
                <Ionicons
                  name="document-text-outline"
                  size={14}
                  color={colors.textMuted}
                />
                <Text style={[styles.snippetLabel, { color: colors.textMuted }]}>
                  Original source excerpt
                </Text>
              </View>
              <Text style={[styles.snippetText, { color: colors.text }]}>
                {insight.sourceSnippet}
              </Text>
            </View>
          </ScrollView>

          {/* Actions */}
          <View style={styles.actionsWrap}>
            <Pressable
              accessibilityRole="button"
              onPress={() => {
                triggerHaptic();
                onAskVeda(insight);
              }}
              style={({ pressed }) => [
                styles.primaryBtn,
                {
                  backgroundColor: colors.primary,
                  opacity: pressed ? 0.88 : 1,
                },
              ]}
            >
              <Ionicons name="sparkles" size={16} color={colors.onPrimary} />
              <Text
                style={[styles.primaryBtnText, { color: colors.onPrimary }]}
              >
                {insight.actionLabel} with Veda
              </Text>
            </Pressable>

            <View style={styles.secondaryRow}>
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  triggerHaptic();
                  onToggleHandled(insight.id);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: colors.secondaryContainer,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Ionicons
                  name={
                    insight.handled ? 'refresh-outline' : 'checkmark-outline'
                  }
                  size={16}
                  color={colors.onSecondaryContainer}
                />
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: colors.onSecondaryContainer },
                  ]}
                >
                  {insight.handled ? 'Reopen' : 'Mark handled'}
                </Text>
              </Pressable>

              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  triggerHaptic();
                  onDismiss(insight.id);
                  onClose();
                }}
                style={({ pressed }) => [
                  styles.secondaryBtn,
                  {
                    backgroundColor: colors.surfaceMuted,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Ionicons
                  name="trash-outline"
                  size={15}
                  color={colors.textSecondary}
                />
                <Text
                  style={[
                    styles.secondaryBtnText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Dismiss
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 28,
    maxHeight: '82%',
    gap: 16,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sourceGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  platformBadge: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sourceName: {
    fontFamily: 'font-semibold',
    fontSize: 14,
  },
  timeText: {
    fontFamily: 'font-regular',
    fontSize: 12,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  body: {
    gap: 12,
  },
  title: {
    fontFamily: 'font-bold',
    fontSize: 20,
    lineHeight: 26,
    letterSpacing: -0.4,
  },
  summary: {
    fontFamily: 'font-regular',
    fontSize: 14.5,
    lineHeight: 21,
  },
  snippetBox: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  snippetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  snippetLabel: {
    fontFamily: 'font-medium',
    fontSize: 12,
  },
  snippetText: {
    fontFamily: 'font-regular',
    fontSize: 13.5,
    lineHeight: 20,
  },
  actionsWrap: {
    gap: 10,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: 999,
    paddingVertical: 14,
  },
  primaryBtnText: {
    fontFamily: 'font-semibold',
    fontSize: 15,
  },
  secondaryRow: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderRadius: 999,
    paddingVertical: 11,
  },
  secondaryBtnText: {
    fontFamily: 'font-medium',
    fontSize: 13.5,
  },
});

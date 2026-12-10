import Ionicons from "@expo/vector-icons/Ionicons";
import { useMutation, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import {
  type DrawerContentComponentProps,
  DrawerContentScrollView,
} from "expo-router/drawer";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { api } from "@/convex/_generated/api";
import type { Doc, Id } from "@/convex/_generated/dataModel";

const NAV_ITEMS: {
  routeName: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  activeIcon: keyof typeof Ionicons.glyphMap;
}[] = [
  {
    routeName: "index",
    label: "Home",
    icon: "home-outline",
    activeIcon: "home",
  },
  {
    routeName: "schedules",
    label: "Schedules",
    icon: "calendar-outline",
    activeIcon: "calendar",
  },
  {
    routeName: "goals",
    label: "Goals",
    icon: "flag-outline",
    activeIcon: "flag",
  },
  {
    routeName: "insights",
    label: "Insights",
    icon: "bar-chart-outline",
    activeIcon: "bar-chart",
  },
  {
    routeName: "profile",
    label: "Profile",
    icon: "person-outline",
    activeIcon: "person",
  },
];

function formatSessionTimestamp(timestampMs: number): string {
  const now = new Date();
  const date = new Date(timestampMs);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;

  const startOfToday = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;

  if (timestampMs >= startOfToday) return "Today";
  if (timestampMs >= startOfYesterday) return "Yesterday";

  const diffDays = Math.floor((startOfToday - timestampMs) / (24 * 60 * 60 * 1000));
  if (diffDays < 6) {
    return date.toLocaleDateString("en-US", { weekday: "short" });
  }

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function VedaDrawerContent(props: DrawerContentComponentProps) {
  const { state, navigation } = props;
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];
  const insets = useSafeAreaInsets();

  const sessions = useQuery(api.session.list);
  const renameSession = useMutation(api.session.rename);
  const removeSession = useMutation(api.session.remove);

  const [renamingSession, setRenamingSession] =
    useState<Doc<"sessions"> | null>(null);
  const [renameText, setRenameText] = useState("");
  const [isSavingRename, setIsSavingRename] = useState(false);

  const activeRoute = state.routes[state.index];
  const activeRouteName = activeRoute?.name;
  const activeSessionId =
    activeRouteName === "index"
      ? (activeRoute?.params as { sessionId?: string } | undefined)?.sessionId
      : undefined;

  const triggerHaptic = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleNewChat = () => {
    triggerHaptic();
    navigation.navigate("index", { sessionId: "" });
    navigation.closeDrawer();
  };

  const handleSelectSession = (sessionId: Id<"sessions">) => {
    triggerHaptic();
    navigation.navigate("index", { sessionId });
    navigation.closeDrawer();
  };

  const handleOpenRename = (session: Doc<"sessions">) => {
    setRenamingSession(session);
    setRenameText(session.title);
  };

  const handleConfirmDelete = (session: Doc<"sessions">) => {
    Alert.alert(
      "Delete chat?",
      `Remove "${session.title}" and all its messages?`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: () => {
            void removeSession({ sessionId: session._id })
              .then(() => {
                navigation.navigate("index", { sessionId: "" });
                navigation.closeDrawer();
              })
              .catch(() => {
                Alert.alert("Could not delete", "Please try again.");
              });
          },
        },
      ]
    );
  };

  const handleLongPressSession = (session: Doc<"sessions">) => {
    triggerHaptic();
    Alert.alert(session.title, "Manage this conversation", [
      {
        text: "Rename",
        onPress: () => handleOpenRename(session),
      },
      {
        text: "Delete",
        style: "destructive",
        onPress: () => handleConfirmDelete(session),
      },
      { text: "Cancel", style: "cancel" },
    ]);
  };

  const handleSaveRename = async () => {
    if (!renamingSession) return;
    const trimmed = renameText.trim();
    if (trimmed.length === 0) return;

    setIsSavingRename(true);
    try {
      await renameSession({
        sessionId: renamingSession._id,
        title: trimmed,
      });
      setRenamingSession(null);
      setRenameText("");
    } catch {
      Alert.alert("Could not rename", "Please try again.");
    } finally {
      setIsSavingRename(false);
    }
  };

  return (
    <>
      <DrawerContentScrollView
        {...props}
        style={{ backgroundColor: colors.background }}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 12,
            paddingBottom: insets.bottom + 20,
          },
        ]}
      >
        {/* Primary Navigation Items */}
        <View style={styles.navSection}>
          {NAV_ITEMS.map((item) => {
            const isActive = activeRouteName === item.routeName;
            return (
              <Pressable
                key={item.routeName}
                accessibilityRole="button"
                accessibilityState={{ selected: isActive }}
                onPress={() => {
                  triggerHaptic();
                  if (item.routeName === "index") {
                    navigation.navigate("index", { sessionId: "" });
                  } else {
                    navigation.navigate(item.routeName);
                  }
                }}
                style={({ pressed }) => [
                  styles.navItem,
                  {
                    backgroundColor: isActive
                      ? colors.surface
                      : pressed
                        ? colors.surfaceMuted
                        : "transparent",
                    borderColor: isActive ? colors.border : "transparent",
                  },
                ]}
              >
                <View
                  style={[
                    styles.navIconWrap,
                    {
                      backgroundColor: isActive
                        ? colors.primary
                        : colors.surfaceMuted,
                    },
                  ]}
                >
                  <Ionicons
                    name={isActive ? item.activeIcon : item.icon}
                    size={18}
                    color={isActive ? colors.onPrimary : colors.textSecondary}
                  />
                </View>
                <Text
                  style={[
                    styles.navLabel,
                    {
                      color: isActive ? colors.text : colors.textSecondary,
                      fontFamily: isActive ? "font-semibold" : "font-medium",
                    },
                  ]}
                >
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Divider */}
        <View style={[styles.divider, { backgroundColor: colors.divider }]} />

        {/* Recent Chats Section */}
        <View style={styles.chatsSection}>
          <View style={styles.chatsHeaderRow}>
            <Text style={[styles.sectionHeader, { color: colors.textMuted }]}>
              Recent chats
            </Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Start new chat"
              onPress={handleNewChat}
              style={({ pressed }) => [
                styles.newChatPill,
                {
                  backgroundColor: colors.surfaceMuted,
                  opacity: pressed ? 0.76 : 1,
                },
              ]}
            >
              <Ionicons name="add" size={14} color={colors.text} />
              <Text style={[styles.newChatText, { color: colors.text }]}>
                New
              </Text>
            </Pressable>
          </View>

          {sessions === undefined ? (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Loading chats…
              </Text>
            </View>
          ) : sessions.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                Your conversations with Xelma will appear here.
              </Text>
            </View>
          ) : (
            <View style={styles.chatList}>
              {sessions.map((session) => {
                const isSelected = activeSessionId === session._id;
                return (
                  <Pressable
                    key={session._id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    onPress={() => handleSelectSession(session._id)}
                    onLongPress={() => handleLongPressSession(session)}
                    delayLongPress={320}
                    style={({ pressed }) => [
                      styles.chatItem,
                      {
                        backgroundColor: isSelected
                          ? colors.surface
                          : pressed
                            ? colors.surfaceMuted
                            : "transparent",
                        borderColor: isSelected ? colors.border : "transparent",
                      },
                    ]}
                  >
                    <Ionicons
                      name={
                        isSelected
                          ? "chatbubble-ellipses"
                          : "chatbubble-ellipses-outline"
                      }
                      size={16}
                      color={isSelected ? colors.primary : colors.textMuted}
                    />
                    <View style={styles.chatTextWrap}>
                      <Text
                        style={[
                          styles.chatTitle,
                          {
                            color: colors.text,
                            fontFamily: isSelected
                              ? "font-semibold"
                              : "font-medium",
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {session.title}
                      </Text>
                      <Text
                        style={[styles.chatTime, { color: colors.textMuted }]}
                      >
                        {formatSessionTimestamp(session.lastMessageAt)}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>
      </DrawerContentScrollView>

      {/* Cross-platform Rename Session Modal */}
      <Modal
        visible={renamingSession !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setRenamingSession(null)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          style={styles.modalOverlay}
        >
          <Pressable
            style={[styles.modalBackdrop, { backgroundColor: colors.overlay }]}
            onPress={() => setRenamingSession(null)}
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                shadowColor: colors.shadow,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              Rename chat
            </Text>
            <TextInput
              value={renameText}
              onChangeText={setRenameText}
              placeholder="Chat title"
              placeholderTextColor={colors.textMuted}
              maxLength={80}
              autoFocus
              selectTextOnFocus
              returnKeyType="done"
              onSubmitEditing={() => void handleSaveRename()}
              style={[
                styles.modalInput,
                {
                  backgroundColor: colors.background,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
            />
            <View style={styles.modalActions}>
              <Pressable
                accessibilityRole="button"
                onPress={() => setRenamingSession(null)}
                style={({ pressed }) => [
                  styles.modalBtn,
                  {
                    backgroundColor: colors.surfaceMuted,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}
              >
                <Text
                  style={[styles.modalBtnText, { color: colors.textSecondary }]}
                >
                  Cancel
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                disabled={isSavingRename || renameText.trim().length === 0}
                onPress={() => void handleSaveRename()}
                style={({ pressed }) => [
                  styles.modalBtn,
                  {
                    backgroundColor:
                      renameText.trim().length > 0
                        ? colors.primary
                        : colors.surfaceMuted,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modalBtnText,
                    {
                      color:
                        renameText.trim().length > 0
                          ? colors.onPrimary
                          : colors.textMuted,
                    },
                  ]}
                >
                  {isSavingRename ? "Saving…" : "Save"}
                </Text>
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    paddingHorizontal: 14,
  },
  navSection: {
    gap: 6,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
  },
  navIconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  navLabel: {
    fontSize: 15.5,
    letterSpacing: -0.2,
  },
  divider: {
    height: 1,
    marginVertical: 18,
    marginHorizontal: 6,
  },
  chatsSection: {
    gap: 10,
  },
  chatsHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 10,
  },
  sectionHeader: {
    fontFamily: "font-semibold",
    fontSize: 12.5,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  newChatPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 999,
  },
  newChatText: {
    fontFamily: "font-semibold",
    fontSize: 12,
  },
  emptyState: {
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  emptyText: {
    fontFamily: "font-regular",
    fontSize: 13,
    lineHeight: 18,
  },
  chatList: {
    gap: 4,
  },
  chatItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 14,
    borderWidth: 1,
  },
  chatTextWrap: {
    flex: 1,
    gap: 2,
  },
  chatTitle: {
    fontSize: 14,
    letterSpacing: -0.1,
  },
  chatTime: {
    fontFamily: "font-regular",
    fontSize: 11.5,
  },
  modalOverlay: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  modalBackdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  modalCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: 24,
    borderWidth: 1,
    padding: 20,
    gap: 14,
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 1,
    shadowRadius: 24,
    elevation: 12,
  },
  modalTitle: {
    fontFamily: "font-bold",
    fontSize: 18,
    letterSpacing: -0.3,
  },
  modalInput: {
    fontFamily: "font-regular",
    fontSize: 15,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  modalActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 10,
    marginTop: 2,
  },
  modalBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
  },
  modalBtnText: {
    fontFamily: "font-semibold",
    fontSize: 14,
  },
});

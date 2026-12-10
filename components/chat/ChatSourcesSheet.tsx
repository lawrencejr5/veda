import Ionicons from "@expo/vector-icons/Ionicons";
import * as Haptics from "expo-haptics";
import * as WebBrowser from "expo-web-browser";
import { useMemo, useState } from "react";
import {
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColorScheme } from "@/components/useColorScheme";
import Colors, { type ThemeColors } from "@/constants/Colors";

export type ChatSource = {
  title: string;
  url: string;
  publishedDate?: string;
};

export function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Source";
  }
}

export function getFaviconUrl(url: string): string | null {
  try {
    const hostname = new URL(url).hostname;
    if (!hostname) return null;
    return `https://www.google.com/s2/favicons?domain=${hostname}&sz=64`;
  } catch {
    return null;
  }
}

function SourceFavicon({
  url,
  size,
  colors,
  style,
}: {
  url: string;
  size: number;
  colors: ThemeColors;
  style?: object;
}) {
  const [failed, setFailed] = useState(false);
  const faviconUrl = useMemo(() => getFaviconUrl(url), [url]);

  if (!faviconUrl || failed) {
    return (
      <View
        style={[
          styles.fallbackFavicon,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colors.surfaceMuted,
          },
          style,
        ]}
      >
        <Ionicons
          name="globe-outline"
          size={Math.max(10, Math.round(size * 0.65))}
          color={colors.textSecondary}
        />
      </View>
    );
  }

  return (
    <Image
      source={{ uri: faviconUrl }}
      onError={() => setFailed(true)}
      style={[
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: colors.surfaceMuted,
        },
        style,
      ]}
    />
  );
}

type ChatSourcesPillProps = {
  sources: ChatSource[];
  onPress: () => void;
};

export function ChatSourcesPill({ sources, onPress }: ChatSourcesPillProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const uniqueDomainSources = useMemo(() => {
    const seen = new Set<string>();
    const picked: ChatSource[] = [];
    for (const source of sources) {
      const host = getHostname(source.url);
      if (seen.has(host)) continue;
      seen.add(host);
      picked.push(source);
      if (picked.length >= 4) break;
    }
    return picked;
  }, [sources]);

  if (sources.length === 0) return null;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`View ${sources.length} web sources`}
      onPress={() => {
        if (Platform.OS !== "web") {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        }
        onPress();
      }}
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          opacity: pressed ? 0.78 : 1,
          transform: [{ scale: pressed ? 0.97 : 1 }],
        },
      ]}
    >
      <View style={styles.faviconStack}>
        {uniqueDomainSources.map((source, index) => (
          <SourceFavicon
            key={`${source.url}-${index}`}
            url={source.url}
            size={16}
            colors={colors}
            style={{
              marginLeft: index > 0 ? -5 : 0,
              borderWidth: 1.5,
              borderColor: colors.surface,
              zIndex: uniqueDomainSources.length - index,
            }}
          />
        ))}
      </View>

      <Text style={[styles.pillText, { color: colors.textSecondary }]}>
        Sources
      </Text>
    </Pressable>
  );
}

type ChatSourcesSheetProps = {
  sources: ChatSource[] | null;
  onClose: () => void;
};

export function ChatSourcesSheet({ sources, onClose }: ChatSourcesSheetProps) {
  const colorScheme = useColorScheme();
  const colors = Colors[colorScheme];

  const triggerHaptic = () => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  };

  const handleOpenSource = async (url: string) => {
    triggerHaptic();
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch {
      // Ignore browser launch cancellation/errors
    }
  };

  return (
    <Modal
      visible={sources !== null && sources.length > 0}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close sources"
          style={[styles.backdrop, { backgroundColor: colors.overlay }]}
          onPress={onClose}
        />

        <View
          style={[
            styles.sheet,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
        >
          <View style={styles.sheetHeader}>
            <View style={styles.headerTitleGroup}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>
                Sources
              </Text>
              {sources && (
                <View
                  style={[
                    styles.countBadge,
                    { backgroundColor: colors.surfaceMuted },
                  ]}
                >
                  <Text
                    style={[styles.countText, { color: colors.textSecondary }]}
                  >
                    {sources.length}
                  </Text>
                </View>
              )}
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close sources sheet"
              onPress={() => {
                triggerHaptic();
                onClose();
              }}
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
            contentContainerStyle={styles.listContent}
          >
            {sources?.map((source, index) => {
              const host = getHostname(source.url);
              return (
                <Pressable
                  key={`${source.url}-${index}`}
                  accessibilityRole="link"
                  accessibilityLabel={`Open ${source.title}`}
                  onPress={() => void handleOpenSource(source.url)}
                  style={({ pressed }) => [
                    styles.sourceRow,
                    {
                      backgroundColor: colors.background,
                      borderColor: colors.border,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}
                >
                  <View style={styles.sourceTopRow}>
                    <View style={styles.domainGroup}>
                      <SourceFavicon
                        url={source.url}
                        size={18}
                        colors={colors}
                      />
                      <Text
                        style={[styles.domainText, { color: colors.primary }]}
                        numberOfLines={1}
                      >
                        {host}
                      </Text>
                      {!!source.publishedDate && (
                        <Text
                          style={[styles.dateText, { color: colors.textMuted }]}
                        >
                          · {source.publishedDate}
                        </Text>
                      )}
                    </View>

                    <Ionicons
                      name="open-outline"
                      size={15}
                      color={colors.textMuted}
                    />
                  </View>

                  <Text
                    style={[styles.sourceTitle, { color: colors.text }]}
                    numberOfLines={2}
                  >
                    {source.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fallbackFavicon: {
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    marginTop: 4,
  },
  faviconStack: {
    flexDirection: "row",
    alignItems: "center",
  },
  pillText: {
    fontFamily: "font-medium",
    fontSize: 12.5,
    letterSpacing: -0.1,
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdrop: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  sheet: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    borderWidth: 1,
    borderBottomWidth: 0,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
    maxHeight: "72%",
    gap: 14,
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  headerTitleGroup: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  sheetTitle: {
    fontFamily: "font-bold",
    fontSize: 19,
    letterSpacing: -0.3,
  },
  countBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
  },
  countText: {
    fontFamily: "font-semibold",
    fontSize: 12,
  },
  closeButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  listContent: {
    gap: 10,
    paddingBottom: 8,
  },
  sourceRow: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    gap: 6,
  },
  sourceTopRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  domainGroup: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  domainText: {
    fontFamily: "font-medium",
    fontSize: 12.5,
    flexShrink: 1,
  },
  dateText: {
    fontFamily: "font-regular",
    fontSize: 12,
  },
  sourceTitle: {
    fontFamily: "font-semibold",
    fontSize: 14.5,
    lineHeight: 20,
    letterSpacing: -0.2,
  },
});

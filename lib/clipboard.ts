import {
  NativeModules,
  Platform,
  TurboModuleRegistry,
  type TurboModule,
} from "react-native";

interface ClipboardTurboModule extends TurboModule {
  setString: (content: string) => void;
}

/**
 * Copy text to the system clipboard across iOS, Android, and Web without
 * requiring an extra native rebuild. Uses React Native's built-in Clipboard
 * TurboModule on native platforms and `navigator.clipboard` on Web.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  if (Platform.OS === "web") {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      return false;
    }
    return false;
  }

  try {
    const turboClipboard = TurboModuleRegistry.get<ClipboardTurboModule>(
      "Clipboard",
    );
    if (turboClipboard && typeof turboClipboard.setString === "function") {
      turboClipboard.setString(text);
      return true;
    }

    const legacyClipboard = NativeModules?.Clipboard as
      | ClipboardTurboModule
      | undefined;
    if (legacyClipboard && typeof legacyClipboard.setString === "function") {
      legacyClipboard.setString(text);
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

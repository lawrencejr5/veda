import { ConvexAuthProvider } from "@convex-dev/auth/react";
import { BottomSheetModalProvider } from "@gorhom/bottom-sheet";
import { ConvexReactClient, useConvexAuth } from "convex/react";
import { useFonts } from "expo-font";
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import * as SystemUI from "expo-system-ui";
import { useEffect } from "react";
import { View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import "react-native-reanimated";

import { useColorScheme } from "@/components/useColorScheme";
import Colors from "@/constants/Colors";
import { hydrateThemePreference } from "@/constants/themePreference";
import { api } from "@/convex/_generated/api";
import { authStorage } from "@/lib/authStorage";

const VedaLightTheme = {
  ...DefaultTheme,
  colors: {
    ...DefaultTheme.colors,
    primary: Colors.light.primary,
    background: Colors.light.background,
    card: Colors.light.surface,
    text: Colors.light.text,
    border: Colors.light.border,
    notification: Colors.light.error,
  },
};

const VedaDarkTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: Colors.dark.primary,
    background: Colors.dark.background,
    card: Colors.dark.surface,
    text: Colors.dark.text,
    border: Colors.dark.border,
    notification: Colors.dark.error,
  },
};

const convex = new ConvexReactClient(process.env.EXPO_PUBLIC_CONVEX_URL!, {
  unsavedChangesWarning: false,
});

const authApi = {
  refreshSession: api.auth.refreshSession,
  signOut: api.auth.signOut,
  isAuthenticated: api.auth.isAuthenticated,
};

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from "expo-router";

// Prevent the splash screen from auto-hiding before fonts and auth state resolve.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    "font-light": require("../assets/fonts/space_grotesk/SpaceGrotesk-Light.ttf"),
    "font-regular": require("../assets/fonts/space_grotesk/SpaceGrotesk-Regular.ttf"),
    "font-medium": require("../assets/fonts/space_grotesk/SpaceGrotesk-Medium.ttf"),
    "font-semibold": require("../assets/fonts/space_grotesk/SpaceGrotesk-SemiBold.ttf"),
    "font-bold": require("../assets/fonts/space_grotesk/SpaceGrotesk-Bold.ttf"),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  if (!loaded) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ConvexAuthProvider client={convex} api={authApi} storage={authStorage}>
        <BottomSheetModalProvider>
          <RootLayoutNav />
        </BottomSheetModalProvider>
      </ConvexAuthProvider>
    </GestureHandlerRootView>
  );
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const { isAuthenticated, isLoading } = useConvexAuth();

  useEffect(() => {
    void hydrateThemePreference();
  }, []);

  useEffect(() => {
    SystemUI.setBackgroundColorAsync(Colors[colorScheme].background).catch(
      () => {}
    );
  }, [colorScheme]);

  useEffect(() => {
    if (!isLoading) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [isLoading]);

  return (
    <ThemeProvider
      value={colorScheme === "dark" ? VedaDarkTheme : VedaLightTheme}
    >
      <StatusBar style={colorScheme === "dark" ? "light" : "dark"} />
      {isLoading ? (
        <View
          style={{ flex: 1, backgroundColor: Colors[colorScheme].background }}
        />
      ) : (
        <Stack>
          <Stack.Protected guard={!isAuthenticated}>
            <Stack.Screen
              name="sign-in"
              options={{ headerShown: false, animation: "fade" }}
            />
          </Stack.Protected>

          <Stack.Protected guard={isAuthenticated}>
            <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
            <Stack.Screen
              name="connected-apps"
              options={{ headerShown: false }}
            />
            <Stack.Screen name="modal" options={{ presentation: "modal" }} />
          </Stack.Protected>
        </Stack>
      )}
    </ThemeProvider>
  );
}

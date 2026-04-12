import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Auth0Provider } from "react-native-auth0";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { authConfig } from "../src/auth/config";
import { PactAuthProvider, usePactAuth } from "../src/auth/PactAuthProvider";
import { AppDataProvider } from "../src/data/provider";
import { OB } from "../src/theme/obsidian";

function AppNavigator() {
  const { isLoading, isSignedIn } = usePactAuth();

  if (!isLoading && !isSignedIn) {
    return (
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: OB.bg },
          animation: "fade",
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack>
    );
  }

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: OB.bg },
        animation: "slide_from_right",
      }}
    >
      <Stack.Screen name="index" options={{ headerShown: false }} />
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="pact/[id]" options={{ headerShown: false }} />
      <Stack.Screen name="login" options={{ headerShown: false }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <Auth0Provider
      domain={authConfig.auth0Domain || "example.us.auth0.com"}
      clientId={authConfig.auth0ClientId || "missing-client-id"}
      useDPoP={false}
    >
      <SafeAreaProvider>
        <PactAuthProvider>
          <AppDataProvider>
            <StatusBar style="light" />
            <AppNavigator />
          </AppDataProvider>
        </PactAuthProvider>
      </SafeAreaProvider>
    </Auth0Provider>
  );
}

import "../global.css";
import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Auth0Provider } from "react-native-auth0";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AuthGate } from "../src/auth/AuthGate";
import { authConfig } from "../src/auth/config";
import { PactAuthProvider } from "../src/auth/PactAuthProvider";
import { AppDataProvider } from "../src/data/provider";
import { OB } from "../src/theme/obsidian";

export default function RootLayout() {
  return (
    <Auth0Provider
      domain={authConfig.auth0Domain || "example.us.auth0.com"}
      clientId={authConfig.auth0ClientId || "missing-client-id"}
    >
      <SafeAreaProvider>
        <PactAuthProvider>
          <StatusBar style="light" />
          <AuthGate>
            <AppDataProvider>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: OB.bg },
                  animation: "slide_from_right",
                }}
              >
                <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
                <Stack.Screen name="pact/[id]" options={{ headerShown: false }} />
              </Stack>
            </AppDataProvider>
          </AuthGate>
        </PactAuthProvider>
      </SafeAreaProvider>
    </Auth0Provider>
  );
}

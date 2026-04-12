import React from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

import { OB, TYPO } from "../theme/obsidian";
import { usePactAuth } from "./PactAuthProvider";

export const AuthGate = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const { currentUser, error, isConfigured, isLoading, isSignedIn, login } = usePactAuth();

  if (isLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: OB.bg,
          alignItems: "center",
          justifyContent: "center",
          gap: 16,
        }}
      >
        <ActivityIndicator size="large" color={OB.accent} />
        <Text style={TYPO.body}>Restoring your session…</Text>
      </View>
    );
  }

  if (isSignedIn) {
    return <>{children}</>;
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{
        flexGrow: 1,
        padding: 24,
        paddingTop: 72,
        paddingBottom: 48,
        justifyContent: "center",
      }}
      showsVerticalScrollIndicator={false}
    >
      <View
        style={{
          backgroundColor: OB.surface,
          borderColor: OB.borderBright,
          borderWidth: 1,
          borderRadius: 20,
          padding: 28,
        }}
      >
        <Text style={[TYPO.label, { color: OB.accent, marginBottom: 12 }]}>AUTH0 SIGN-IN</Text>
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>Log in to open your Pact account</Text>
        <Text style={[TYPO.body, { marginBottom: 28 }]}>
          Auth0 now handles sign-in and sessions. Once you’re authenticated, the app loads
          your Pact profile and wallet from the backend.
        </Text>

        <View
          style={{
            backgroundColor: OB.surfaceHover,
            borderColor: OB.border,
            borderWidth: 1,
            borderRadius: 14,
            padding: 16,
            marginBottom: 20,
          }}
        >
          <Text style={[TYPO.label, { marginBottom: 10 }]}>CURRENT STATUS</Text>
          <Text style={TYPO.body}>
            {isConfigured
              ? "Ready to authenticate with Auth0."
              : "Missing Auth0 or API env vars. Add the values from mobile/.env.example before signing in."}
          </Text>
          {currentUser ? (
            <Text style={[TYPO.body, { marginTop: 10 }]}>
              Signed in as {currentUser.user.email}
            </Text>
          ) : null}
          {error ? (
            <Text style={[TYPO.body, { color: OB.warning, marginTop: 10 }]}>{error}</Text>
          ) : null}
        </View>

        <Pressable
          onPress={() => void login()}
          disabled={!isConfigured}
          style={{
            borderRadius: 14,
            paddingVertical: 18,
            alignItems: "center",
            backgroundColor: isConfigured ? OB.accent : OB.borderBright,
          }}
        >
          <Text
            style={[
              TYPO.label,
              {
                color: isConfigured ? "#02140B" : OB.textMuted,
                fontSize: 11,
                letterSpacing: 1.8,
              },
            ]}
          >
            CONTINUE WITH AUTH0
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

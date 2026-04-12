import React from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

import { NoticeCard } from "../components/ui/primitives";
import { OB, TYPO } from "../theme/obsidian";
import { usePactAuth } from "./PactAuthProvider";

export const AuthScreen = ({
  authError,
}: {
  authError?: { title: string; body: string } | null;
}) => {
  const { currentUser, error, isConfigured, isLoading, login } = usePactAuth();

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
          Pact uses Auth0 Universal Login. When you continue, Auth0 opens the hosted sign-in
          screen where users enter their email and password securely.
        </Text>

        {authError ? (
          <View style={{ marginBottom: 20 }}>
            <NoticeCard title={authError.title} body={authError.body} />
          </View>
        ) : null}

        <View
          style={{
            backgroundColor: OB.surfaceHover,
            borderColor: OB.border,
            borderWidth: 1,
            borderRadius: 14,
            padding: 16,
            marginBottom: 20,
            gap: 10,
          }}
        >
          <Text style={[TYPO.label, { marginBottom: 2 }]}>CURRENT STATUS</Text>
          <Text style={TYPO.body}>
            {isConfigured
              ? "Ready to open the hosted Auth0 email/password login."
              : "Missing Auth0 or API env vars. Add the values in mobile/.env before signing in."}
          </Text>
          {currentUser ? (
            <Text style={TYPO.body}>Signed in as {currentUser.user.email}</Text>
          ) : null}
          {error ? (
            <Text style={[TYPO.body, { color: OB.warning }]}>{error}</Text>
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
            CONTINUE TO SECURE SIGN-IN
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

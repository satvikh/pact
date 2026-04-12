import React, { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

import { InputField, NoticeCard } from "../components/ui/primitives";
import { OB, TYPO } from "../theme/obsidian";
import { usePactAuth } from "./PactAuthProvider";

export const AuthScreen = () => {
  const { currentUser, error, isConfigured, isLoading, signIn, signUp } = usePactAuth();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const copy = useMemo(
    () =>
      mode === "sign-in"
        ? {
            eyebrow: "SUPABASE SIGN-IN",
            title: "Log in to open your Pact account",
            body:
              "Use your Pact email and password to sign in. Supabase manages the auth session, and the backend loads your profile and wallet after login.",
            button: "SIGN IN",
            toggle: "Need an account? Create one",
          }
        : {
            eyebrow: "SUPABASE SIGN-UP",
            title: "Create your Pact account",
            body:
              "Set up your account with email and password. Once Supabase creates the session, Pact links or creates your app profile and wallet automatically.",
            button: "CREATE ACCOUNT",
            toggle: "Already have an account? Sign in",
          },
    [mode],
  );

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
        <Text style={TYPO.body}>Restoring your session...</Text>
      </View>
    );
  }

  const handleSubmit = async () => {
    setSubmitError(null);

    if (mode === "sign-up" && !name.trim()) {
      setSubmitError("Name is required to create an account.");
      return;
    }

    if (!email.trim()) {
      setSubmitError("Email is required.");
      return;
    }

    if (password.length < 6) {
      setSubmitError("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === "sign-in") {
        await signIn(email, password);
      } else {
        await signUp(name, email, password);
      }
    } catch (authError) {
      setSubmitError(authError instanceof Error ? authError.message : "Authentication failed.");
    } finally {
      setIsSubmitting(false);
    }
  };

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
        <Text style={[TYPO.label, { color: OB.accent, marginBottom: 12 }]}>{copy.eyebrow}</Text>
        <Text style={[TYPO.h1, { marginBottom: 12 }]}>{copy.title}</Text>
        <Text style={[TYPO.body, { marginBottom: 28 }]}>{copy.body}</Text>

        <View style={{ gap: 12, marginBottom: 20 }}>
          {mode === "sign-up" ? (
            <InputField value={name} onChangeText={setName} placeholder="Your name" />
          ) : null}
          <InputField value={email} onChangeText={setEmail} placeholder="Email" />
          <InputField
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            secureTextEntry
          />
        </View>

        {submitError ? (
          <View style={{ marginBottom: 20 }}>
            <NoticeCard title="Authentication failed" body={submitError} />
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
              ? "Ready to authenticate with Supabase email/password."
              : "Missing Supabase or API env vars. Add the values in mobile/.env before signing in."}
          </Text>
          {currentUser ? <Text style={TYPO.body}>Signed in as {currentUser.email}</Text> : null}
          {error ? <Text style={[TYPO.body, { color: OB.warning }]}>{error}</Text> : null}
        </View>

        <Pressable
          onPress={() => void handleSubmit()}
          disabled={!isConfigured || isSubmitting}
          style={{
            borderRadius: 14,
            paddingVertical: 18,
            alignItems: "center",
            backgroundColor: isConfigured && !isSubmitting ? OB.accent : OB.borderBright,
            marginBottom: 12,
          }}
        >
          <Text
            style={[
              TYPO.label,
              {
                color: isConfigured && !isSubmitting ? "#02140B" : OB.textMuted,
                fontSize: 11,
                letterSpacing: 1.8,
              },
            ]}
          >
            {isSubmitting ? "WORKING..." : copy.button}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            setMode((current) => (current === "sign-in" ? "sign-up" : "sign-in"));
            setSubmitError(null);
          }}
          style={{ alignItems: "center", paddingVertical: 10 }}
        >
          <Text style={[TYPO.small, { color: OB.textMuted }]}>{copy.toggle}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
};

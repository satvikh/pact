import React, { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { BouncyPressable, InputField } from "../components/ui/primitives";
import { OB, TYPO, FONT_DISPLAY, FONT_MONO } from "../theme/obsidian";
import { usePactAuth } from "./PactAuthProvider";

export const AuthScreen = () => {
  const { error, isConfigured, isLoading, signIn, signUp } = usePactAuth();
  const [mode, setMode] = useState<"sign-in" | "sign-up">("sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isSignIn = mode === "sign-in";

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
        <Text style={[TYPO.small, { color: OB.textMuted }]}>
          Restoring session...
        </Text>
      </View>
    );
  }

  const handleSubmit = async () => {
    setSubmitError(null);

    if (!isSignIn && !name.trim()) {
      setSubmitError("Name is required.");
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
      if (isSignIn) {
        await signIn(email, password);
      } else {
        await signUp(name, email, password);
      }
    } catch (authError) {
      setSubmitError(
        authError instanceof Error ? authError.message : "Authentication failed."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: OB.bg }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 28,
        paddingTop: 96,
        paddingBottom: 48,
        justifyContent: "center",
      }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      {/* ── Brand mark ── */}
      <View style={{ marginBottom: 56 }}>
        <View style={{ flexDirection: "row", gap: 5, marginBottom: 18 }}>
          {[1, 0.6, 0.3].map((opacity, i) => (
            <View
              key={i}
              style={{
                width: 7,
                height: 7,
                borderRadius: 3.5,
                backgroundColor: OB.accent,
                opacity,
              }}
            />
          ))}
        </View>
        <Text
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: 60,
            fontWeight: "800",
            color: OB.textPrimary,
            letterSpacing: -4,
            lineHeight: 56,
          }}
        >
          PACT
        </Text>
        <Text
          style={[
            TYPO.small,
            { color: OB.textMuted, marginTop: 10, letterSpacing: 1 },
          ]}
        >
          {isSignIn ? "Welcome back." : "Create your account."}
        </Text>
      </View>

      {process.env.EXPO_PUBLIC_REVIEWER_DEMO === "yes" && (
        <Text style={[TYPO.small, { color: OB.textSecondary, marginBottom: 16 }]}>
          Reviewer demo · Use a disposable email, a unique password and sample photos only. Stakes use devnet test tokens with no cash value.
        </Text>
      )}

      {/* ── Inputs ── */}
      <View style={{ gap: 12, marginBottom: 8 }}>
        {!isSignIn && (
          <InputField
            value={name}
            onChangeText={setName}
            placeholder="Name"
          />
        )}
        <InputField
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          keyboardType="email-address"
        />
        <InputField
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          secureTextEntry
        />
      </View>

      {/* ── Errors ── */}
      {(submitError || error) && (
        <View style={{ marginBottom: 16 }}>
          <Text
            style={[
              TYPO.small,
              { color: OB.danger, marginTop: 10, letterSpacing: 0.5 },
            ]}
          >
            {submitError ?? error}
          </Text>
        </View>
      )}

      {/* ── Submit ── */}
      <View style={{ marginTop: 16 }}>
        <BouncyPressable
          onPress={() => void handleSubmit()}
          disabled={!isConfigured || isSubmitting}
        >
          <View
            style={{
              backgroundColor:
                isConfigured && !isSubmitting ? OB.accent : OB.borderBright,
              borderRadius: 12,
              paddingVertical: 20,
              alignItems: "center",
              shadowColor: isConfigured ? OB.accent : "transparent",
              shadowOpacity: 0.4,
              shadowRadius: 22,
              shadowOffset: { width: 0, height: 8 },
            }}
          >
            <Text
              style={{
                fontFamily: FONT_DISPLAY,
                fontSize: 14,
                fontWeight: "700",
                color:
                  isConfigured && !isSubmitting ? "#000000" : OB.textMuted,
                letterSpacing: 0.8,
              }}
            >
              {isSubmitting
                ? "WORKING..."
                : isSignIn
                ? "SIGN IN"
                : "CREATE ACCOUNT"}
            </Text>
          </View>
        </BouncyPressable>

        {!isConfigured && (
          <Text
            style={[
              TYPO.small,
              { color: OB.textMuted, textAlign: "center", marginTop: 10 },
            ]}
          >
            Config missing — check your .env file.
          </Text>
        )}
      </View>

      {/* ── Toggle ── */}
      <Pressable
        onPress={() => {
          setMode((cur) => (cur === "sign-in" ? "sign-up" : "sign-in"));
          setSubmitError(null);
        }}
        style={{ alignItems: "center", paddingVertical: 20, marginTop: 8 }}
      >
        <Text style={[TYPO.small, { color: OB.textMuted }]}>
          {isSignIn ? "New here? Create an account" : "Already have one? Sign in"}
        </Text>
      </Pressable>
    </ScrollView>
  );
};

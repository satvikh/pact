import React, { useRef, useEffect } from "react";
import { View, Text, Pressable, Animated, Easing, TextInput } from "react-native";
import { OB, TYPO, FONT_DISPLAY, FONT_MONO } from "../../theme/obsidian";

export function FadeUp({ delay = 0, children, distance = 15 }: { delay?: number; children: React.ReactNode; distance?: number }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(distance)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 500, delay, useNativeDriver: true, easing: Easing.out(Easing.cubic) }),
      Animated.spring(ty, { toValue: 0, delay, useNativeDriver: true, friction: 9, tension: 50 }),
    ]).start();
  }, []);
  return <Animated.View style={{ opacity, transform: [{ translateY: ty }] }}>{children}</Animated.View>;
}

export function BouncyPressable({ children, onPress, style, disabled }: { children: React.ReactNode; onPress?: () => void; style?: any; disabled?: boolean }) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      disabled={disabled}
      onPressIn={() => Animated.spring(scale, { toValue: 0.97, useNativeDriver: true, speed: 40 }).start()}
      onPressOut={() => {
        Animated.spring(scale, { toValue: 1, useNativeDriver: true, speed: 30, bounciness: 5 }).start();
        if (onPress) onPress();
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>{children}</Animated.View>
    </Pressable>
  );
}

export function BlinkingCursor() {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 0, duration: 400, useNativeDriver: true, easing: Easing.step0 }),
        Animated.timing(opacity, { toValue: 1, duration: 400, useNativeDriver: true, easing: Easing.step0 })
      ])
    ).start();
  }, []);
  return <Animated.View style={{ width: 12, height: 24, backgroundColor: OB.accent, opacity, marginLeft: 8, marginTop: 4 }} />;
}

export function WalletDot() {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.2, duration: 1500, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
        Animated.timing(pulse, { toValue: 1, duration: 1500, useNativeDriver: true, easing: Easing.inOut(Easing.ease) }),
      ])
    ).start();
  }, []);
  return (
    <View style={{ position: "relative", justifyContent: "center", alignItems: "center", width: 14, height: 14 }}>
      <Animated.View style={{
        position: "absolute", width: 14, height: 14, borderRadius: 7,
        backgroundColor: OB.accent, opacity: Animated.multiply(pulse, 0.3),
      }} />
      <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: OB.accent, shadowColor: OB.accent, shadowOpacity: 1, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } }} />
    </View>
  );
}

export function SectionLabel({ label }: { label: string }) {
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16, marginTop: 32 }}>
      <View style={{ height: 1, width: 24, backgroundColor: OB.borderBright }} />
      <Text style={[TYPO.label, { color: OB.textMuted }]}>{label}</Text>
      <View style={{ height: 1, flex: 1, backgroundColor: OB.border }} />
    </View>
  );
}

export function Avatar({ letter, size = 22, bold = false }: { letter: string; size?: number; bold?: boolean }) {
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: OB.surfaceHover, borderWidth: 1, borderColor: OB.borderBright,
      alignItems: "center", justifyContent: "center",
    }}>
      <Text style={{ fontFamily: FONT_MONO, fontSize: size * 0.45, color: bold ? OB.textPrimary : OB.textSecondary, fontWeight: bold ? "700" : "400" }}>{letter}</Text>
    </View>
  );
}

export function Pill({ label, variant = "green" }: { label: string; variant?: "green" | "amber" | "red" | "muted" }) {
  const colors = {
    green: { color: OB.accent, bg: OB.accentDim, border: "rgba(0, 255, 136, 0.2)" },
    amber: { color: OB.warning, bg: OB.warningDim, border: "rgba(255, 176, 0, 0.2)" },
    red: { color: OB.danger, bg: OB.dangerDim, border: "rgba(255, 51, 102, 0.2)" },
    muted: { color: OB.textSecondary, bg: OB.surfaceHover, border: OB.borderBright },
  }[variant];

  return (
    <View style={{
      backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.border, borderRadius: 4,
      paddingHorizontal: 8, paddingVertical: 4,
    }}>
      <Text style={[TYPO.small, { color: colors.color, fontWeight: "600", letterSpacing: 1, textTransform: "uppercase" }]}>
        {label}
      </Text>
    </View>
  );
}

export function ProgressBar({ fill }: { fill: number }) {
  return (
    <View style={{ height: 2, backgroundColor: OB.borderBright, marginTop: 16, overflow: "hidden" }}>
      <View style={{ height: "100%", backgroundColor: OB.accent, width: `${fill}%` as any }} />
    </View>
  );
}

export function CTA({
  label,
  onPress,
  variant = "primary",
  disabled = false,
}: {
  label: string;
  onPress?: () => void;
  variant?: "primary" | "secondary" | "danger";
  disabled?: boolean;
}) {
  const isPrimary = variant === "primary";
  const isDanger = variant === "danger";
  
  return (
    <BouncyPressable onPress={onPress} disabled={disabled}>
      <View style={{
        backgroundColor: isPrimary ? OB.accent : isDanger ? "transparent" : OB.surface,
        borderWidth: 1, borderColor: isPrimary ? OB.accent : isDanger ? OB.danger : OB.borderBright,
        borderRadius: 8, paddingVertical: 18, alignItems: "center",
        shadowColor: isPrimary ? OB.accent : "transparent", shadowOpacity: isPrimary ? 0.3 : 0, shadowRadius: 16, shadowOffset: { width: 0, height: 6 },
        opacity: disabled ? 0.45 : 1,
      }}>
        <Text style={{ fontFamily: FONT_DISPLAY, fontSize: 14, fontWeight: "700", color: isPrimary ? "#000000" : isDanger ? OB.danger : OB.textPrimary, letterSpacing: 0.5 }}>
          {label}
        </Text>
      </View>
    </BouncyPressable>
  );
}

export function FieldLabel({ text, rightElement }: { text: string; rightElement?: React.ReactNode }) {
  return (
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", marginBottom: 10 }}>
      <Text style={TYPO.label}>{text}</Text>
      {rightElement}
    </View>
  );
}

export function BackRow({ label, onBack }: { label: string; onBack?: () => void }) {
  return (
    <BouncyPressable onPress={onBack} style={{ flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 32, alignSelf: "flex-start" }}>
      <View style={{
        width: 28, height: 28, borderRadius: 14, backgroundColor: OB.surface,
        borderWidth: 1, borderColor: OB.borderBright, alignItems: "center", justifyContent: "center"
      }}>
        <View style={{ width: 6, height: 6, borderLeftWidth: 1.5, borderBottomWidth: 1.5, borderColor: OB.textPrimary, transform: [{ rotate: "45deg" }, { translateX: 2 }, { translateY: -2 }] }} />
      </View>
      <Text style={[TYPO.label, { color: OB.textPrimary, letterSpacing: 1.5 }]}>{label}</Text>
    </BouncyPressable>
  );
}

export function MetricBox({ value, label, valueColor }: { value: string; label: string; valueColor?: string }) {
  return (
    <View style={{
      flex: 1, backgroundColor: OB.surface, borderWidth: 1, borderColor: OB.borderBright,
      borderRadius: 8, padding: 20, position: "relative", overflow: "hidden"
    }}>
      {/* Subtle background glow */}
      {valueColor && <View style={{ position: "absolute", top: -20, right: -20, width: 60, height: 60, borderRadius: 30, backgroundColor: valueColor, opacity: 0.03, filter: "blur(20px)" as any }} />}
      <Text style={[TYPO.dataMd, { color: valueColor || OB.textPrimary, marginBottom: 8, fontSize: 20 }]}>{value}</Text>
      <Text style={TYPO.label}>{label}</Text>
    </View>
  );
}

export function RuleBox({ text, icon = "::" }: { text: string; icon?: string }) {
  return (
    <View style={{
      backgroundColor: OB.surfaceHover, borderWidth: 1, borderColor: OB.borderBright,
      borderRadius: 8, paddingHorizontal: 16, paddingVertical: 14,
      flexDirection: "row", alignItems: "flex-start", gap: 12
    }}>
      <Text style={{ fontFamily: FONT_MONO, fontSize: 12, color: OB.accent, fontWeight: "700", marginTop: 2 }}>{icon}</Text>
      <Text style={[TYPO.body, { color: OB.textSecondary, flex: 1 }]}>{text}</Text>
    </View>
  );
}

export function InputField({
  value,
  onChangeText,
  placeholder,
  multiline = false,
  keyboardType,
  secureTextEntry = false,
}: {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  multiline?: boolean;
  keyboardType?: "default" | "numeric" | "email-address" | "url";
  secureTextEntry?: boolean;
}) {
  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={OB.textMuted}
      keyboardType={keyboardType}
      multiline={multiline}
      secureTextEntry={secureTextEntry}
      style={{
        backgroundColor: OB.surface,
        borderWidth: 1,
        borderColor: OB.borderBright,
        borderRadius: 8,
        paddingHorizontal: 18,
        paddingVertical: multiline ? 18 : 16,
        minHeight: multiline ? 120 : undefined,
        color: OB.textPrimary,
        fontFamily: FONT_MONO,
        fontSize: 12,
        lineHeight: 18,
        textAlignVertical: multiline ? "top" : "center",
      }}
    />
  );
}

export function ChoiceChip({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
}) {
  return (
    <BouncyPressable onPress={onPress}>
      <View
        style={{
          backgroundColor: selected ? OB.accentDim : OB.surface,
          borderWidth: 1,
          borderColor: selected ? OB.accent : OB.borderBright,
          borderRadius: 999,
          paddingHorizontal: 14,
          paddingVertical: 10,
        }}
      >
        <Text
          style={[
            TYPO.label,
            {
              color: selected ? OB.accent : OB.textSecondary,
            },
          ]}
        >
          {label}
        </Text>
      </View>
    </BouncyPressable>
  );
}

export function NoticeCard({
  title,
  body,
}: {
  title: string;
  body: string;
}) {
  return (
    <View
      style={{
        backgroundColor: OB.surface,
        borderWidth: 1,
        borderColor: OB.borderBright,
        borderRadius: 12,
        padding: 20,
      }}
    >
      <Text style={[TYPO.h3, { marginBottom: 8 }]}>{title}</Text>
      <Text style={TYPO.body}>{body}</Text>
    </View>
  );
}

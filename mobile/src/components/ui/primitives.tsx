import React, { useRef, useEffect } from "react";
import { View, Text, Pressable, Animated, Easing, TextInput } from "react-native";
import { OB, TYPO, FONT_DISPLAY, FONT_MONO } from "../../theme/obsidian";

export function FadeUp({
  delay = 0,
  children,
  distance = 22,
}: {
  delay?: number;
  children: React.ReactNode;
  distance?: number;
}) {
  const opacity = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(distance)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 580,
        delay,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
      Animated.spring(ty, {
        toValue: 0,
        delay,
        useNativeDriver: true,
        friction: 8,
        tension: 45,
      }),
    ]).start();
  }, []);
  return (
    <Animated.View style={{ opacity, transform: [{ translateY: ty }] }}>
      {children}
    </Animated.View>
  );
}

export function BouncyPressable({
  children,
  onPress,
  style,
  disabled,
}: {
  children: React.ReactNode;
  onPress?: () => void;
  style?: any;
  disabled?: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() =>
        Animated.spring(scale, {
          toValue: 0.96,
          useNativeDriver: true,
          speed: 40,
        }).start()
      }
      onPressOut={() => {
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          speed: 28,
          bounciness: 7,
        }).start();
      }}
    >
      <Animated.View style={[style, { transform: [{ scale }] }]}>
        {children}
      </Animated.View>
    </Pressable>
  );
}

export function BlinkingCursor() {
  const opacity = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0,
          duration: 400,
          useNativeDriver: true,
          easing: Easing.step0,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 400,
          useNativeDriver: true,
          easing: Easing.step0,
        }),
      ])
    ).start();
  }, []);
  return (
    <Animated.View
      style={{
        width: 12,
        height: 24,
        backgroundColor: OB.accent,
        opacity,
        marginLeft: 8,
        marginTop: 4,
      }}
    />
  );
}

export function WalletDot() {
  const pulse = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 0.15,
          duration: 1800,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
        Animated.timing(pulse, {
          toValue: 1,
          duration: 1800,
          useNativeDriver: true,
          easing: Easing.inOut(Easing.ease),
        }),
      ])
    ).start();
  }, []);
  return (
    <View
      style={{
        position: "relative",
        justifyContent: "center",
        alignItems: "center",
        width: 14,
        height: 14,
      }}
    >
      <Animated.View
        style={{
          position: "absolute",
          width: 14,
          height: 14,
          borderRadius: 7,
          backgroundColor: OB.accent,
          opacity: Animated.multiply(pulse, 0.4),
        }}
      />
      <View
        style={{
          width: 7,
          height: 7,
          borderRadius: 3.5,
          backgroundColor: OB.accent,
          shadowColor: OB.accent,
          shadowOpacity: 1,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 0 },
        }}
      />
    </View>
  );
}

export function SectionLabel({ label }: { label: string }) {
  return (
    <View
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        marginBottom: 16,
        marginTop: 36,
      }}
    >
      <View style={{ height: 1, width: 20, backgroundColor: OB.border }} />
      <Text style={[TYPO.label, { color: OB.textMuted, letterSpacing: 2 }]}>
        {label}
      </Text>
      <View style={{ height: 1, flex: 1, backgroundColor: OB.border }} />
    </View>
  );
}

export function Avatar({
  letter,
  size = 22,
  bold = false,
}: {
  letter: string;
  size?: number;
  bold?: boolean;
}) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: OB.surfaceHover,
        borderWidth: 1,
        borderColor: OB.borderBright,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        style={{
          fontFamily: FONT_MONO,
          fontSize: size * 0.45,
          color: bold ? OB.textPrimary : OB.textSecondary,
          fontWeight: bold ? "700" : "400",
        }}
      >
        {letter}
      </Text>
    </View>
  );
}

export function Pill({
  label,
  variant = "green",
}: {
  label: string;
  variant?: "green" | "amber" | "red" | "muted";
}) {
  const colors = {
    green: {
      color: OB.accent,
      bg: OB.accentDim,
      border: "rgba(0, 255, 136, 0.22)",
    },
    amber: {
      color: OB.warning,
      bg: OB.warningDim,
      border: "rgba(255, 176, 0, 0.22)",
    },
    red: {
      color: OB.danger,
      bg: OB.dangerDim,
      border: "rgba(255, 51, 102, 0.22)",
    },
    muted: {
      color: OB.textSecondary,
      bg: OB.surfaceHover,
      border: OB.borderBright,
    },
  }[variant];

  return (
    <View
      style={{
        backgroundColor: colors.bg,
        borderWidth: 1,
        borderColor: colors.border,
        borderRadius: 5,
        paddingHorizontal: 9,
        paddingVertical: 5,
      }}
    >
      <Text
        style={[
          TYPO.small,
          {
            color: colors.color,
            fontWeight: "600",
            letterSpacing: 1.2,
            textTransform: "uppercase",
          },
        ]}
      >
        {label}
      </Text>
    </View>
  );
}

export function ProgressBar({ fill }: { fill: number }) {
  const width = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(width, {
      toValue: fill,
      duration: 950,
      delay: 450,
      useNativeDriver: false,
      easing: Easing.out(Easing.cubic),
    }).start();
  }, [fill]);
  return (
    <View
      style={{
        height: 3,
        backgroundColor: OB.border,
        marginTop: 18,
        borderRadius: 2,
        overflow: "hidden",
      }}
    >
      <Animated.View
        style={{
          height: "100%",
          borderRadius: 2,
          backgroundColor: OB.accent,
          width: width.interpolate({
            inputRange: [0, 100],
            outputRange: ["0%", "100%"],
          }),
          shadowColor: OB.accent,
          shadowOpacity: 0.8,
          shadowRadius: 5,
          shadowOffset: { width: 0, height: 0 },
        }}
      />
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
      <View
        style={{
          backgroundColor: isPrimary
            ? OB.accent
            : isDanger
            ? "transparent"
            : OB.surface,
          borderWidth: 1,
          borderColor: isPrimary
            ? OB.accent
            : isDanger
            ? OB.danger
            : OB.borderBright,
          borderRadius: 10,
          paddingVertical: 18,
          alignItems: "center",
          shadowColor: isPrimary ? OB.accent : isDanger ? OB.danger : "transparent",
          shadowOpacity: isPrimary ? 0.35 : isDanger ? 0.2 : 0,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: 6 },
          opacity: disabled ? 0.45 : 1,
        }}
      >
        <Text
          style={{
            fontFamily: FONT_DISPLAY,
            fontSize: 14,
            fontWeight: "700",
            color: isPrimary ? "#000000" : isDanger ? OB.danger : OB.textPrimary,
            letterSpacing: 0.8,
          }}
        >
          {label}
        </Text>
      </View>
    </BouncyPressable>
  );
}

export function FieldLabel({
  text,
  rightElement,
}: {
  text: string;
  rightElement?: React.ReactNode;
}) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-end",
        marginBottom: 10,
      }}
    >
      <Text style={TYPO.label}>{text}</Text>
      {rightElement}
    </View>
  );
}

export function BackRow({
  label,
  onBack,
}: {
  label: string;
  onBack?: () => void;
}) {
  return (
    <BouncyPressable
      onPress={onBack}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 10,
        marginBottom: 32,
        alignSelf: "flex-start",
      }}
    >
      <View
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          backgroundColor: OB.surface,
          borderWidth: 1,
          borderColor: OB.borderBright,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View
          style={{
            width: 7,
            height: 7,
            borderLeftWidth: 1.5,
            borderBottomWidth: 1.5,
            borderColor: OB.textPrimary,
            transform: [{ rotate: "45deg" }, { translateX: 2 }, { translateY: -2 }],
          }}
        />
      </View>
      <Text style={[TYPO.label, { color: OB.textPrimary, letterSpacing: 1.5 }]}>
        {label}
      </Text>
    </BouncyPressable>
  );
}

export function MetricBox({
  value,
  label,
  valueColor,
}: {
  value: string;
  label: string;
  valueColor?: string;
}) {
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: OB.surface,
        borderWidth: 1,
        borderColor: OB.borderBright,
        borderRadius: 12,
        padding: 22,
        overflow: "hidden",
      }}
    >
      <Text
        style={{
          fontFamily: FONT_MONO,
          fontSize: 28,
          fontWeight: "700",
          color: valueColor || OB.textPrimary,
          marginBottom: 8,
          letterSpacing: -0.5,
          fontVariant: ["tabular-nums"],
        }}
      >
        {value}
      </Text>
      <Text style={[TYPO.label, { color: OB.textMuted }]}>{label}</Text>
    </View>
  );
}

export function RuleBox({
  text,
  icon = "::",
}: {
  text: string;
  icon?: string;
}) {
  return (
    <View
      style={{
        backgroundColor: OB.surfaceHover,
        borderWidth: 1,
        borderColor: OB.borderBright,
        borderRadius: 10,
        paddingHorizontal: 18,
        paddingVertical: 16,
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 12,
      }}
    >
      <Text
        style={{
          fontFamily: FONT_MONO,
          fontSize: 13,
          color: OB.accent,
          fontWeight: "700",
          marginTop: 2,
        }}
      >
        {icon}
      </Text>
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
        borderRadius: 10,
        paddingHorizontal: 18,
        paddingVertical: multiline ? 18 : 16,
        minHeight: multiline ? 120 : undefined,
        color: OB.textPrimary,
        fontFamily: FONT_MONO,
        fontSize: 13,
        lineHeight: 20,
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
          paddingHorizontal: 16,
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
        borderColor: OB.border,
        borderRadius: 12,
        padding: 22,
      }}
    >
      <Text style={[TYPO.h3, { marginBottom: 8 }]}>{title}</Text>
      <Text style={TYPO.body}>{body}</Text>
    </View>
  );
}
